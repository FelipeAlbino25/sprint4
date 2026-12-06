
import { prisma } from "../lib/prisma.js";
import type { Prisma } from "../generated/prisma/client.js";

export class AprovacaoRepository {
  constructor(private db: Prisma.TransactionClient = prisma) {}

  listarProprietariosPendentes() {
    return this.db.usuario.findMany({
      where: {
        perfil: "PROPRIETARIO",
        statusAprovacao: "PENDENTE_APROVACAO",
      },
      select: {
        id: true,
        nome: true,
        nomeUsuario: true,
        perfil: true,
        ativo: true,
        statusAprovacao: true,
        criadoEm: true,
        atualizadoEm: true,
      },
    });
  }

  listarQuadrasPendentes() {
    return this.db.quadra.findMany({
      where: {
        status: "PENDENTE_APROVACAO",
      },
      include: {
        esportes: {
          include: { esporte: true },
        },
        fotos: true,
      },
    });
  }

  buscarUsuario(id: number) {
    return this.db.usuario.findUnique({
      where: { id },
      omit: { senha: true },
    });
  }

  buscarQuadra(id: number) {
    return this.db.quadra.findUnique({
      where: { id },
    });
  }

  atualizarProprietario(id: number, aprovado: boolean) {
    return this.db.usuario.updateMany({
      where: {
        id,
        perfil: "PROPRIETARIO",
        statusAprovacao: "PENDENTE_APROVACAO",
      },
      data: {
        ativo: aprovado,
        statusAprovacao: aprovado ? "APROVADO" : "REJEITADO",
      },
    });
  }

  atualizarQuadra(id: number, aprovado: boolean) {
    return this.db.quadra.updateMany({
      where: {
        id,
        status: "PENDENTE_APROVACAO",
      },
      data: {
        status: aprovado ? "ATIVA" : "REJEITADA",
      },
    });
  }
}
