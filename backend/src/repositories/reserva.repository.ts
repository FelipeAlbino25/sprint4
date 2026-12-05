import { prisma } from "../lib/prisma.js";
import type { Prisma } from "../generated/prisma/client.js";

export interface FiltroReserva {
  quadraId?: number;
  status?: string;
  dataInicio?: Date;
  dataFim?: Date;
}

const includeDetalhes = {
  quadra: {
    select: {
      id: true,
      nome: true,
      endereco: true,
      modoConfirmacao: true,
      proprietarioId: true,
    },
  },
  praticante: {
    select: {
      id: true,
      nome: true,
      nomeUsuario: true,
    },
  },
  historicos: {
    orderBy: { criadoEm: "desc" as const },
    include: {
      usuarioResponsavel: {
        select: {
          id: true,
          nome: true,
          nomeUsuario: true,
          perfil: true,
        },
      },
    },
  },
  transacoes: {
    orderBy: { criadoEm: "desc" as const },
    include: {
      usuarioResponsavel: {
        select: {
          id: true,
          nome: true,
          nomeUsuario: true,
        },
      },
    },
  },
  notificacoes: {
    orderBy: { criadoEm: "desc" as const },
  },
};

export class ReservaRepository {
  async contarPorQuadra(quadraIds: number[], inicio: Date, fim: Date) {
    if (!quadraIds.length) return new Map<number, number>();
    const grupos = await prisma.reserva.groupBy({
      by: ["quadraId"],
      where: {
        quadraId: { in: quadraIds },
        status: { notIn: ["CANCELADA", "RECUSADA"] },
        inicio: { lt: fim },
        fim: { gt: inicio },
      },
      _count: { _all: true },
    });
    return new Map(grupos.map((grupo) => [grupo.quadraId, grupo._count._all]));
  }
  async quadrasOcupadas(quadraIds: number[], inicio: Date, fim: Date) {
    if (!quadraIds.length) return new Set<number>();
    const reservas = await prisma.reserva.findMany({
      where: {
        quadraId: { in: quadraIds },
        status: { notIn: ["CANCELADA", "RECUSADA"] },
        inicio: { lt: fim },
        fim: { gt: inicio },
      },
      select: { quadraId: true },
    });
    return new Set(reservas.map((reserva) => reserva.quadraId));
  }
  async temReservasFuturas(quadraId: number) {
    return (
      (await prisma.reserva.count({
        where: {
          quadraId,
          inicio: { gt: new Date() },
          status: { notIn: ["CANCELADA", "RECUSADA", "CONCLUIDA"] },
        },
      })) > 0
    );
  }

  listarPorProprietario(proprietarioId: number, filtros: FiltroReserva = {}) {
    const where: Prisma.ReservaWhereInput = {
      quadra: { proprietarioId },
    };

    if (filtros.quadraId !== undefined) {
      where.quadraId = filtros.quadraId;
    }

    if (filtros.status) {
      where.status = filtros.status;
    }

    if (filtros.dataInicio || filtros.dataFim) {
      where.inicio = {
        ...(filtros.dataInicio ? { gte: filtros.dataInicio } : {}),
        ...(filtros.dataFim ? { lte: filtros.dataFim } : {}),
      };
    }

    return prisma.reserva.findMany({
      where,
      include: includeDetalhes,
      orderBy: [{ inicio: "desc" }, { id: "desc" }],
    });
  }

  buscarPorIdDoProprietario(proprietarioId: number, id: number) {
    return prisma.reserva.findFirst({
      where: {
        id,
        quadra: { proprietarioId },
      },
      include: includeDetalhes,
    });
  }

  atualizar(id: number, data: Prisma.ReservaUpdateInput) {
    return prisma.reserva.update({
      where: { id },
      data,
      include: includeDetalhes,
    });
  }

  salvarHistorico(data: Prisma.HistoricoReservaUncheckedCreateInput) {
    return prisma.historicoReserva.create({
      data,
    });
  }
}
