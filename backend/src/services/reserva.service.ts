import { AuditoriaRepository } from "../repositories/auditoria.repository.js";
import { NotificacaoRepository } from "../repositories/notificacao.repository.js";
import { QuadraRepository } from "../repositories/quadra.repository.js";
import {
  ReservaRepository,
  type FiltroReserva,
} from "../repositories/reserva.repository.js";
import { TransacaoRepository } from "../repositories/transacao.repository.js";
import { UsuarioRepository } from "../repositories/usuario.repository.js";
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
  "EXPIRADA",
] as const;

export const TEMPO_BLOQUEIO_MINUTOS = 30;

const HORA_INICIAL_GRADE = 8;
const HORA_FINAL_GRADE = 22;

const STATUS_SOMENTE_LEITURA = new Set([
  "CONCLUIDA",
  "CANCELADA",
  "RECUSADA",
  "EXPIRADA",
]);

export interface FiltroReservaInput {
  quadraId?: string | number;
  status?: string;
  dataInicio?: string;
  dataFim?: string;
}

export interface CriarReservaInput {
  praticanteId?: number | string;
  quadraId?: number | string;
  esporteId?: number | string;
  data?: string;
  horarios?: unknown;
}

export interface ResumoNovaReserva {
  quadraId: number;
  quadraNome: string;
  esporteId: number;
  esporteNome: string;
  data: string;
  inicio: string;
  fim: string;
  horas: number;
  precoHora: number;
  valorTotal: number;
}

export interface DetalhesConflitoReserva {
  horariosConflitantes: { inicio: string; fim: string; status: string }[];
  alternativas: { inicio: string; horarios: string[] }[];
}

type ReservaDetalhada = Awaited<
  ReturnType<ReservaRepository["buscarPorIdDoProprietario"]>
>;

export interface RespostaCriacaoReserva {
  reserva: NonNullable<ReservaDetalhada>;
  resumo: ResumoNovaReserva;
  mensagem: string;
  notificacao: {
    registrada: boolean;
    titulo: string;
    mensagem: string;
    envioExternoSimulado: boolean;
  } | null;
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
    private quadras = new QuadraRepository(),
    private usuarios = new UsuarioRepository(),
  ) {}

  async listar(proprietarioId: number, filtrosInput: FiltroReservaInput = {}) {
    await this.reservas.expirarVencidas();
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

  async criar(input: CriarReservaInput = {}): Promise<RespostaCriacaoReserva> {
    const praticanteId = this.inteiroObrigatorio(input.praticanteId, "praticante");
    const quadraId = this.inteiroObrigatorio(input.quadraId, "quadra");
    const esporteId = this.inteiroObrigatorio(input.esporteId, "esporte");

    const praticante = await this.usuarios.buscarPorId(praticanteId);
    if (!praticante) {
      throw criarErro("Praticante não encontrado.", 404);
    }
    if (!praticante.ativo) {
      throw criarErro("Cadastro do praticante está inativo.", 403);
    }
    if (praticante.perfil !== "PRATICANTE") {
      throw criarErro(
        "Apenas praticantes podem realizar reservas avulsas.",
        403,
      );
    }

    const quadra = await this.quadras.buscarAtiva(quadraId);
    if (!quadra) {
      throw criarErro("Quadra não encontrada ou não está ativa.", 404);
    }

    const esporte = quadra.esportes.find(
      (item) => item.esporteId === esporteId,
    )?.esporte;
    if (!esporte) {
      throw criarErro(
        "O esporte selecionado não é oferecido por esta quadra.",
        400,
      );
    }

    const dia = this.dataDaReserva(input.data);
    const horarios = this.normalizarHorarios(input.horarios);
    const inicio = this.montarHorario(dia, horarios[0]);
    const fim = this.montarHorario(
      dia,
      this.formatarHora(
        this.minutosDoHorario(horarios[horarios.length - 1]) + 60,
      ),
    );

    if (inicio.getTime() < Date.now()) {
      throw criarErro("Não é possível reservar horários no passado.", 400);
    }

    const horas = horarios.length;
    const precoHora = Number(quadra.precoHora);
    const valorTotal = Number((precoHora * horas).toFixed(2));
    const expiraEm = new Date(Date.now() + TEMPO_BLOQUEIO_MINUTOS * 60_000);

    const resultado = await this.reservas.criarComBloqueio(
      {
        quadraId,
        praticanteId,
        esporteId,
        inicio,
        fim,
        valorTotal,
        status: "AGUARDANDO_PAGAMENTO",
        expiraEm,
      },
      inicio,
      fim,
    );

    if (!resultado.reserva) {
      const alternativas = await this.sugerirAlternativas(
        quadraId,
        dia,
        horas,
        inicio,
      );
      throw Object.assign(
        new Error(
          "Os horários selecionados não estão mais disponíveis. Escolha outro horário.",
        ),
        {
          status: 409,
          detalhes: {
            horariosConflitantes: resultado.conflitos.map((conflito) => ({
              inicio: conflito.inicio.toISOString(),
              fim: conflito.fim.toISOString(),
              status: conflito.status,
            })),
            alternativas,
          } satisfies DetalhesConflitoReserva,
        },
      );
    }

    const reserva = resultado.reserva;
    await this.reservas.salvarHistorico({
      reservaId: reserva.id,
      statusAnterior: null,
      statusNovo: "AGUARDANDO_PAGAMENTO",
      usuarioResponsavelId: praticanteId,
      observacao: "Reserva avulsa criada pelo praticante.",
    });

    await this.auditoria.registrar("criação de reserva avulsa", quadraId, {
      reservaId: reserva.id,
      praticanteId,
      esporteId,
      inicio: inicio.toISOString(),
      fim: fim.toISOString(),
      valorTotal,
      expiraEm: expiraEm.toISOString(),
    });

    const inicioTexto = horarios[0];
    const fimTexto = this.formatarHora(
      this.minutosDoHorario(horarios[horas - 1]) + 60,
    );
    const expiraTexto = this.formatarHora(
      expiraEm.getHours() * 60 + expiraEm.getMinutes(),
    );
    const titulo = "Reserva criada";
    const mensagemNotificacao = `Sua reserva na quadra ${quadra.nome} para ${this.formatarData(dia)} das ${inicioTexto} às ${fimTexto} aguarda pagamento até ${expiraTexto}.`;
    const notificacao = await this.notificarPraticante(
      praticanteId,
      reserva.id,
      quadraId,
      titulo,
      mensagemNotificacao,
    );

    return {
      reserva,
      resumo: {
        quadraId,
        quadraNome: quadra.nome,
        esporteId,
        esporteNome: esporte.nome,
        data: this.formatarDataIso(dia),
        inicio: inicioTexto,
        fim: fimTexto,
        horas,
        precoHora,
        valorTotal,
      },
      mensagem: `Reserva criada com sucesso. Aguardando pagamento até ${expiraTexto}.`,
      notificacao,
    };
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

  private inteiroObrigatorio(valor: unknown, campo: string): number {
    const numero = Number(valor);
    if (!Number.isInteger(numero) || numero <= 0) {
      throw criarErro(`Informe um identificador de ${campo} válido.`, 400);
    }
    return numero;
  }

  private dataDaReserva(valor?: string): Date {
    const limpo = typeof valor === "string" ? valor.trim() : "";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(limpo)) {
      throw criarErro("Data inválida; use o formato AAAA-MM-DD.", 400);
    }
    const [ano, mes, dia] = limpo.split("-").map(Number);
    const resultado = new Date(ano, mes - 1, dia);
    if (
      resultado.getFullYear() !== ano ||
      resultado.getMonth() !== mes - 1 ||
      resultado.getDate() !== dia
    ) {
      throw criarErro("Data inválida.", 400);
    }
    return resultado;
  }

  private normalizarHorarios(valor: unknown): string[] {
    if (!Array.isArray(valor) || valor.length === 0) {
      throw criarErro("Selecione ao menos um horário.", 400);
    }

    const minutos = valor.map((horario) => {
      if (
        typeof horario !== "string" ||
        !/^([01]\d|2[0-3]):[0-5]\d$/.test(horario)
      ) {
        throw criarErro("Horário inválido; use o formato HH:mm.", 400);
      }
      const total = this.minutosDoHorario(horario);
      if (total % 60 !== 0) {
        throw criarErro("Os horários devem ser de hora em hora.", 400);
      }
      if (
        total < HORA_INICIAL_GRADE * 60 ||
        total > (HORA_FINAL_GRADE - 1) * 60
      ) {
        throw criarErro(
          `Horário fora da grade de funcionamento (${String(HORA_INICIAL_GRADE).padStart(2, "0")}:00 às ${HORA_FINAL_GRADE}:00).`,
          400,
        );
      }
      return total;
    });

    const unicos = [...new Set(minutos)].sort((a, b) => a - b);
    if (unicos.length !== minutos.length) {
      throw criarErro("Horários duplicados na seleção.", 400);
    }
    for (let indice = 1; indice < unicos.length; indice += 1) {
      if (unicos[indice] !== unicos[indice - 1] + 60) {
        throw criarErro("Selecione apenas horários consecutivos.", 400);
      }
    }

    return unicos.map((total) => this.formatarHora(total));
  }

  private async sugerirAlternativas(
    quadraId: number,
    dia: Date,
    horas: number,
    referencia: Date,
  ) {
    const inicioDia = new Date(dia);
    inicioDia.setHours(HORA_INICIAL_GRADE, 0, 0, 0);
    const fimDia = new Date(dia);
    fimDia.setHours(HORA_FINAL_GRADE, 0, 0, 0);

    const bloqueios = await this.reservas.listarIntervalosBloqueados(
      quadraId,
      inicioDia,
      fimDia,
    );

    const agora = new Date();
    const referenciaMinutos =
      referencia.getHours() * 60 + referencia.getMinutes();
    const livres: number[] = [];

    for (
      let minuto = HORA_INICIAL_GRADE * 60;
      minuto + horas * 60 <= HORA_FINAL_GRADE * 60;
      minuto += 60
    ) {
      const slotInicio = new Date(
        dia.getFullYear(),
        dia.getMonth(),
        dia.getDate(),
        0,
        minuto,
      );
      if (slotInicio.getTime() < agora.getTime()) continue;

      const slotFim = new Date(slotInicio.getTime() + horas * 60_000);
      const ocupado = bloqueios.some(
        (bloqueio) =>
          bloqueio.inicio.getTime() < slotFim.getTime() &&
          bloqueio.fim.getTime() > slotInicio.getTime(),
      );
      if (!ocupado) livres.push(minuto);
    }

    return livres
      .sort(
        (a, b) =>
          Math.abs(a - referenciaMinutos) - Math.abs(b - referenciaMinutos) ||
          a - b,
      )
      .slice(0, 3)
      .map((minuto) => ({
        inicio: this.formatarHora(minuto),
        horarios: Array.from({ length: horas }, (_, indice) =>
          this.formatarHora(minuto + indice * 60),
        ),
      }));
  }

  private minutosDoHorario(horario: string): number {
    const [horas, minutos] = horario.split(":").map(Number);
    return horas * 60 + minutos;
  }

  private formatarHora(minutos: number): string {
    const horas = Math.floor(minutos / 60) % 24;
    const resto = minutos % 60;
    return `${String(horas).padStart(2, "0")}:${String(resto).padStart(2, "0")}`;
  }

  private montarHorario(dia: Date, horario: string): Date {
    return new Date(
      dia.getFullYear(),
      dia.getMonth(),
      dia.getDate(),
      0,
      this.minutosDoHorario(horario),
    );
  }

  private formatarData(dia: Date): string {
    return dia.toLocaleDateString("pt-BR");
  }

  private formatarDataIso(dia: Date): string {
    return `${dia.getFullYear()}-${String(dia.getMonth() + 1).padStart(2, "0")}-${String(dia.getDate()).padStart(2, "0")}`;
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
