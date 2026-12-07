
import { prisma } from "../lib/prisma.js";
import { AprovacaoRepository } from "../repositories/aprovacao.repository.js";

type TipoCadastro = "PROPRIETARIO" | "QUADRA";

function criarErro(mensagem: string, status: number) {
  return Object.assign(new Error(mensagem), { status });
}

export class AprovacaoService {
  constructor(private aprovacoes = new AprovacaoRepository()) {}

  async listarPendentes() {
    return {
      proprietarios:
        await this.aprovacoes.listarProprietariosPendentes(),
      quadras:
        await this.aprovacoes.listarQuadrasPendentes(),
    };
  }

  async aprovar(
    administradorId: number,
    tipo: TipoCadastro,
    id: number,
  ) {
    return this.registrarDecisao(
      administradorId, tipo, id, true
    );
  }

  async rejeitar(
    administradorId: number,
    tipo: TipoCadastro,
    id: number,
    justificativa: string,
  ) {
    if (
      typeof justificativa !== "string" ||
      !justificativa.trim()
    ) {
      throw criarErro("Informe a justificativa da rejeição.", 400);
    }

    return this.registrarDecisao(
      administradorId,
      tipo,
      id,
      false,
      justificativa.trim(),
    );
  }

  private async registrarDecisao(
    administradorId: number,
    tipo: TipoCadastro,
    id: number,
    aprovado: boolean,
    justificativa?: string,
  ) {
    if (tipo !== "PROPRIETARIO" && tipo !== "QUADRA") {
      throw criarErro("Tipo de cadastro inválido.", 400);
    }

    if (!Number.isInteger(id) || id <= 0) {
      throw criarErro("Identificador inválido.", 400);
    }

    return prisma.$transaction(async (db) => {
      const repositorio = new AprovacaoRepository(db);

      const administrador =
        await repositorio.buscarUsuario(administradorId);

      if (
        !administrador ||
        administrador.perfil !== "ADMINISTRADOR" ||
        !administrador.ativo
      ) {
        throw criarErro("Acesso não autorizado.", 403);
      }

      let interessadoId: number;

      if (tipo === "PROPRIETARIO") {
        const proprietario =
          await repositorio.buscarUsuario(id);

        if (!proprietario) {
          throw criarErro("Proprietário não encontrado.", 404);
        }

        const resultado =
          await repositorio.atualizarProprietario(id, aprovado);

        if (resultado.count === 0) {
          throw criarErro("Cadastro não está pendente.", 409);
        }

        interessadoId = proprietario.id;
      } else {
        const quadra = await repositorio.buscarQuadra(id);

        if (!quadra) {
          throw criarErro("Quadra não encontrada.", 404);
        }

        const resultado =
          await repositorio.atualizarQuadra(id, aprovado);

        if (resultado.count === 0) {
          throw criarErro("Quadra não está pendente.", 409);
        }

        interessadoId = quadra.proprietarioId;
      }

      const titulo = aprovado
        ? "Cadastro aprovado"
        : "Cadastro rejeitado";

      const mensagem = aprovado
        ? "Seu cadastro foi aprovado pelo administrador."
        : `Seu cadastro foi rejeitado. Motivo: ${justificativa}`;

      await db.notificacao.create({
        data: {
          usuarioId: interessadoId,
          titulo,
          mensagem,
          lida: false,
        },
      });

      await db.registroOperacao.create({
        data: {
          evento: aprovado
            ? "aprovação de cadastro"
            : "rejeição de cadastro",
          quadraId: tipo === "QUADRA" ? id : null,
          detalhes: {
            administradorId,
            tipo,
            cadastroId: id,
            decisao: aprovado ? "APROVADO" : "REJEITADO",
            justificativa: justificativa ?? null,
          },
        },
      });

      return { mensagem };
    });
  }
}
