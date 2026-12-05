import { AuditoriaRepository } from "../repositories/auditoria.repository.js";
import { NotificacaoRepository } from "../repositories/notificacao.repository.js";
import {
  ReservaRepository,
  type FiltroReserva,
} from "../repositories/reserva.repository.js";
import { TransacaoRepository } from "../repositories/transacao.repository.js";
import type {
  GatewayPagamento,
  ResultadoReembolso,
} from "../external/gateway-pagamento.js";
import type { ServicoNotificacao } from "../external/notificacao.js";

export const STATUS_RESERVA_VALIDOS = [
  "AGUARDANDO_PAGAMENTO",
  "AGUARDANDO_CONFIRMACAO",
  "CONFIRMADA",
  "RECUSADA",
  "CANCELADA",
  "CONCLUIDA",
] as const;

const STATUS_SOMENTE_LEITURA = new Set(["CONCLUIDA", "CANCELADA", "RECUSADA"]);

export interface FiltroReservaInput {
  quadraId?: string | number;
  status?: string;
  dataInicio?: string;
  dataFim?: string;
}

export interface RespostaAcaoReserva {
  reserva: Awaited<ReturnType<ReservaRepository["buscarPorIdDoProprietario"]>>;
  mensagem: string;
  reembolso: ResultadoReembolso | null;
  notificacao: {
    registrada: boolean;
    titulo: string;
    mensagem: string;
    envioExternoSimulado: boolean;
  } | null;
}

function criarErro(mensagem: string, status: number) {
  return Object.assign(new Error(mensagem), { status });
}

function parseDataFiltro(valor: string, fimDoDia: boolean): Date {
  const limpo = valor.trim();
  const somenteData = /^(\d{4})-(\d{2})-(\d{2})$/.exec(limpo);
  if (somenteData) {
    const ano = Number(somenteData[1]);
    const mes = Number(somenteData[2]) - 1;
    const dia = Number(somenteData[3]);
    return fimDoDia
      ? new Date(ano, mes, dia, 23, 59, 59, 999)
      : new Date(ano, mes, dia, 0, 0, 0, 0);
  }

  const parsed = new Date(limpo);
  if (Number.isNaN(parsed.getTime())) {
    throw criarErro("Data de filtro inválida. Use o formato AAAA-MM-DD.", 400);
  }
  return parsed;
}

function formatarValor(valor: number): string {
  return `R$ ${valor.toFixed(2).replace(".", ",")}`;
}

export class ReservaService {
  constructor(
    private reservas = new ReservaRepository(),
    private transacoes = new TransacaoRepository(),
    private notificacoes = new NotificacaoRepository(),
    private auditoria = new AuditoriaRepository(),
    private gatewayPagamento: GatewayPagamento,
    private servicoNotificacao: ServicoNotificacao,
  ) {}

  async listar(proprietarioId: number, filtrosInput: FiltroReservaInput = {}) {
    const filtros: FiltroReserva = {};

    if (
      filtrosInput.quadraId !== undefined &&
      String(filtrosInput.quadraId).trim() !== "" &&
      String(filtrosInput.quadraId) !== "TODAS"
    ) {
      const quadraId = Number(filtrosInput.quadraId);
      if (!Number.isInteger(quadraId) || quadraId <= 0) {
        throw criarErro("Identificador de quadra inválido.", 400);
      }
      filtros.quadraId = quadraId;
    }

    if (
      filtrosInput.status &&
      filtrosInput.status.trim() !== "" &&
      filtrosInput.status !== "TODOS"
    ) {
      const status = filtrosInput.status.trim().toUpperCase();
      if (
        !(STATUS_RESERVA_VALIDOS as readonly string[]).includes(status)
      ) {
        throw criarErro("Status de filtro inválido.", 400);
      }
      filtros.status = status;
    }

    if (filtrosInput.dataInicio && filtrosInput.dataInicio.trim() !== "") {
      filtros.dataInicio = parseDataFiltro(filtrosInput.dataInicio, false);
    }

    if (filtrosInput.dataFim && filtrosInput.dataFim.trim() !== "") {
      filtros.dataFim = parseDataFiltro(filtrosInput.dataFim, true);
    }

    if (
      filtros.dataInicio &&
      filtros.dataFim &&
      filtros.dataInicio.getTime() > filtros.dataFim.getTime()
    ) {
      throw criarErro(
        "A data inicial do período não pode ser posterior à data final.",
        400,
      );
    }

    return this.reservas.listarPorProprietario(proprietarioId, filtros);
  }

  async buscarDetalhes(proprietarioId: number, reservaId: number) {
    const reserva = await this.reservas.buscarPorIdDoProprietario(
      proprietarioId,
      reservaId,
    );
    if (!reserva) {
      throw criarErro("Reserva não encontrada.", 404);
    }
    return reserva;
  }

  async confirmar(
    proprietarioId: number,
    reservaId: number,
  ): Promise<RespostaAcaoReserva> {
    const reserva = await this.buscarDetalhes(proprietarioId, reservaId);

    if (STATUS_SOMENTE_LEITURA.has(reserva.status)) {
      throw criarErro(
        "Reservas concluídas, canceladas ou recusadas permitem apenas leitura.",
        409,
      );
    }

    if (reserva.status !== "AGUARDANDO_CONFIRMACAO") {
      throw criarErro(
        "Apenas reservas com status 'Aguardando confirmação' podem ser confirmadas.",
        409,
      );
    }

    const statusAnterior = reserva.status;
    await this.reservas.atualizar(reserva.id, { status: "CONFIRMADA" });

    await this.reservas.salvarHistorico({
      reservaId: reserva.id,
      statusAnterior,
      statusNovo: "CONFIRMADA",
      usuarioResponsavelId: proprietarioId,
      observacao: "Reserva confirmada pelo proprietário.",
    });

    await this.auditoria.registrar("confirmação de reserva", reserva.quadraId, {
      reservaId: reserva.id,
      proprietarioId,
      statusAnterior,
      statusNovo: "CONFIRMADA",
    });

    const titulo = "Reserva confirmada";
    const mensagemNotificacao = `Sua reserva na quadra ${reserva.quadra.nome} foi confirmada pelo proprietário.`;
    const notificacao = await this.notificarPraticante(
      reserva.praticanteId,
      reserva.id,
      reserva.quadraId,
      titulo,
      mensagemNotificacao,
    );

    const atualizada = await this.buscarDetalhes(proprietarioId, reserva.id);
    return {
      reserva: atualizada,
      mensagem: "Reserva confirmada com sucesso.",
      reembolso: null,
      notificacao,
    };
  }

  async recusar(
    proprietarioId: number,
    reservaId: number,
    justificativa?: string,
  ): Promise<RespostaAcaoReserva> {
    const justificativaLimpa = this.validarJustificativa(justificativa);
    const reserva = await this.buscarDetalhes(proprietarioId, reservaId);

    if (STATUS_SOMENTE_LEITURA.has(reserva.status)) {
      throw criarErro(
        "Reservas concluídas, canceladas ou recusadas permitem apenas leitura.",
        409,
      );
    }

    if (reserva.status !== "AGUARDANDO_CONFIRMACAO") {
      throw criarErro(
        "Apenas reservas com status 'Aguardando confirmação' podem ser recusadas. Para reservas ativas, utilize o cancelamento.",
        409,
      );
    }

    const reembolso = await this.processarReembolsoIntegral(
      reserva.id,
      Number(reserva.valorTotal),
      proprietarioId,
    );

    const statusAnterior = reserva.status;
    await this.reservas.atualizar(reserva.id, {
      status: "RECUSADA",
      justificativa: justificativaLimpa,
    });

    await this.reservas.salvarHistorico({
      reservaId: reserva.id,
      statusAnterior,
      statusNovo: "RECUSADA",
      usuarioResponsavelId: proprietarioId,
      observacao: justificativaLimpa,
    });

    await this.auditoria.registrar("recusa de reserva", reserva.quadraId, {
      reservaId: reserva.id,
      proprietarioId,
      statusAnterior,
      statusNovo: "RECUSADA",
      justificativa: justificativaLimpa,
      reembolso: reembolso
        ? {
            codigo: reembolso.codigoReembolso,
            valor: reembolso.valorReembolsado,
            simulado: reembolso.simulado,
          }
        : null,
    });

    const titulo = "Reserva recusada";
    const mensagemNotificacao = reembolso
      ? `Sua reserva na quadra ${reserva.quadra.nome} foi recusada. Motivo: ${justificativaLimpa}. Reembolso integral de ${formatarValor(reembolso.valorReembolsado)} solicitado (código ${reembolso.codigoReembolso}).`
      : `Sua reserva na quadra ${reserva.quadra.nome} foi recusada. Motivo: ${justificativaLimpa}.`;
    const notificacao = await this.notificarPraticante(
      reserva.praticanteId,
      reserva.id,
      reserva.quadraId,
      titulo,
      mensagemNotificacao,
    );

    const atualizada = await this.buscarDetalhes(proprietarioId, reserva.id);
    return {
      reserva: atualizada,
      mensagem: reembolso
        ? `Reserva recusada. Reembolso integral de ${formatarValor(reembolso.valorReembolsado)} solicitado ao gateway (simulado) e praticante notificado.`
        : "Reserva recusada e praticante notificado.",
      reembolso,
      notificacao,
    };
  }

  async cancelar(
    proprietarioId: number,
    reservaId: number,
    justificativa?: string,
  ): Promise<RespostaAcaoReserva> {
    const justificativaLimpa = this.validarJustificativa(justificativa);
    const reserva = await this.buscarDetalhes(proprietarioId, reservaId);

    if (STATUS_SOMENTE_LEITURA.has(reserva.status)) {
      throw criarErro(
        "Reservas concluídas, canceladas ou recusadas permitem apenas leitura.",
        409,
      );
    }

    const pagamentoExistente = await this.transacoes.buscarPagamentoPorReserva(
      reserva.id,
    );
    const reservaPaga =
      reserva.status === "CONFIRMADA" ||
      reserva.status === "AGUARDANDO_CONFIRMACAO" ||
      pagamentoExistente !== null;

    const reembolso = reservaPaga
      ? await this.processarReembolsoIntegral(
          reserva.id,
          Number(reserva.valorTotal),
          proprietarioId,
          pagamentoExistente?.gatewayTxId,
        )
      : null;

    const statusAnterior = reserva.status;
    await this.reservas.atualizar(reserva.id, {
      status: "CANCELADA",
      justificativa: justificativaLimpa,
    });

    await this.reservas.salvarHistorico({
      reservaId: reserva.id,
      statusAnterior,
      statusNovo: "CANCELADA",
      usuarioResponsavelId: proprietarioId,
      observacao: justificativaLimpa,
    });

    await this.auditoria.registrar(
      "cancelamento de reserva pelo proprietário",
      reserva.quadraId,
      {
        reservaId: reserva.id,
        proprietarioId,
        statusAnterior,
        statusNovo: "CANCELADA",
        justificativa: justificativaLimpa,
        reembolso: reembolso
          ? {
              codigo: reembolso.codigoReembolso,
              valor: reembolso.valorReembolsado,
              simulado: reembolso.simulado,
            }
          : null,
      },
    );

    const titulo = "Reserva cancelada pelo proprietário";
    const mensagemNotificacao = reembolso
      ? `Sua reserva na quadra ${reserva.quadra.nome} foi cancelada pelo proprietário. Motivo: ${justificativaLimpa}. Reembolso integral de ${formatarValor(reembolso.valorReembolsado)} solicitado (código ${reembolso.codigoReembolso}).`
      : `Sua reserva na quadra ${reserva.quadra.nome} foi cancelada pelo proprietário. Motivo: ${justificativaLimpa}.`;
    const notificacao = await this.notificarPraticante(
      reserva.praticanteId,
      reserva.id,
      reserva.quadraId,
      titulo,
      mensagemNotificacao,
    );

    const atualizada = await this.buscarDetalhes(proprietarioId, reserva.id);
    return {
      reserva: atualizada,
      mensagem: reembolso
        ? `Reserva cancelada, horário liberado e reembolso integral de ${formatarValor(reembolso.valorReembolsado)} solicitado ao gateway (simulado).`
        : "Reserva cancelada e horário liberado com sucesso.",
      reembolso,
      notificacao,
    };
  }

  private validarJustificativa(justificativa?: string): string {
    const limpa = typeof justificativa === "string" ? justificativa.trim() : "";
    if (!limpa) {
      throw criarErro("Informe a justificativa obrigatória.", 400);
    }
    return limpa;
  }

  private async processarReembolsoIntegral(
    reservaId: number,
    valorTotal: number,
    proprietarioId: number,
    gatewayTxIdInformado?: string,
  ): Promise<ResultadoReembolso | null> {
    if (valorTotal <= 0) {
      return null;
    }

    const pagamento = gatewayTxIdInformado
      ? null
      : await this.transacoes.buscarPagamentoPorReserva(reservaId);
    const txOriginal =
      gatewayTxIdInformado ?? pagamento?.gatewayTxId ?? `TX-RES-${reservaId}`;

    const resultado = await this.gatewayPagamento.solicitarReembolsoIntegral(
      txOriginal,
      valorTotal,
    );

    if (!resultado.aprovado) {
      throw criarErro(
        resultado.mensagem ||
          "Não foi possível solicitar o reembolso no gateway de pagamento.",
        502,
      );
    }

    await this.transacoes.salvar({
      reservaId,
      gatewayTxId: resultado.codigoReembolso,
      tipo: "REEMBOLSO",
      valor: valorTotal,
      status: "REEMBOLSADO",
      usuarioResponsavelId: proprietarioId,
    });

    return resultado;
  }

  private async notificarPraticante(
    praticanteId: number | null,
    reservaId: number,
    quadraId: number,
    titulo: string,
    mensagem: string,
  ) {
    if (!praticanteId) {
      return null;
    }

    await this.notificacoes.salvar({
      usuarioId: praticanteId,
      reservaId,
      titulo,
      mensagem,
      lida: false,
    });

    let envioExternoSimulado = false;
    try {
      const envio = await this.servicoNotificacao.enviarCanaisExternos(
        praticanteId,
        titulo,
        mensagem,
      );
      envioExternoSimulado = envio.enviado;
      if (!envio.enviado) {
        await this.auditoria.registrar("falha no envio externo de notificação", quadraId, {
          reservaId,
          praticanteId,
          titulo,
        });
      }
    } catch {
      await this.auditoria.registrar("falha no envio externo de notificação", quadraId, {
        reservaId,
        praticanteId,
        titulo,
      });
    }

    return {
      registrada: true,
      titulo,
      mensagem,
      envioExternoSimulado,
    };
  }
}
