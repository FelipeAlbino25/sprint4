import { prisma } from "../lib/prisma.js";
import type { Prisma } from "../generated/prisma/client.js";

export interface FiltroReserva {
  quadraId?: number;
  status?: string;
  dataInicio?: Date;
  dataFim?: Date;
}

export const STATUS_QUE_NAO_BLOQUEIAM = [
  "CANCELADA",
  "RECUSADA",
  "EXPIRADA",
] as const;

export function whereReservaBloqueante(
  inicio: Date,
  fim: Date,
  agora = new Date(),
): Prisma.ReservaWhereInput {
  return {
    status: { notIn: [...STATUS_QUE_NAO_BLOQUEIAM] },
    inicio: { lt: fim },
    fim: { gt: inicio },
    NOT: { status: "AGUARDANDO_PAGAMENTO", expiraEm: { lt: agora } },
  };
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
  esporte: true,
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
        ...whereReservaBloqueante(inicio, fim),
        quadraId: { in: quadraIds },
      },
      _count: { _all: true },
    });
    return new Map(grupos.map((grupo) => [grupo.quadraId, grupo._count._all]));
  }
  async quadrasOcupadas(quadraIds: number[], inicio: Date, fim: Date) {
    if (!quadraIds.length) return new Set<number>();
    const reservas = await prisma.reserva.findMany({
      where: {
        ...whereReservaBloqueante(inicio, fim),
        quadraId: { in: quadraIds },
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
          status: {
            notIn: ["CANCELADA", "RECUSADA", "EXPIRADA", "CONCLUIDA"],
          },
        },
      })) > 0
    );
  }

  async expirarVencidas(agora = new Date()) {
    const vencidas = await prisma.reserva.findMany({
      where: {
        status: "AGUARDANDO_PAGAMENTO",
        expiraEm: { lt: agora },
      },
      select: { id: true, quadraId: true },
    });
    if (!vencidas.length) return 0;

    await prisma.$transaction(
      vencidas.flatMap((reserva) => [
        prisma.reserva.update({
          where: { id: reserva.id },
          data: {
            status: "EXPIRADA",
            justificativa:
              "Bloqueio temporário expirado por falta de pagamento.",
          },
        }),
        prisma.historicoReserva.create({
          data: {
            reservaId: reserva.id,
            statusAnterior: "AGUARDANDO_PAGAMENTO",
            statusNovo: "EXPIRADA",
            observacao:
              "Bloqueio temporário expirado automaticamente por falta de pagamento.",
          },
        }),
      ]),
    );
    return vencidas.length;
  }

  async criarComBloqueio(
    data: Prisma.ReservaUncheckedCreateInput,
    inicio: Date,
    fim: Date,
  ) {
    return prisma.$transaction(async (tx) => {
      const agora = new Date();
      const vencidas = await tx.reserva.findMany({
        where: {
          status: "AGUARDANDO_PAGAMENTO",
          expiraEm: { lt: agora },
        },
        select: { id: true },
      });
      for (const vencida of vencidas) {
        await tx.reserva.update({
          where: { id: vencida.id },
          data: {
            status: "EXPIRADA",
            justificativa:
              "Bloqueio temporário expirado por falta de pagamento.",
          },
        });
        await tx.historicoReserva.create({
          data: {
            reservaId: vencida.id,
            statusAnterior: "AGUARDANDO_PAGAMENTO",
            statusNovo: "EXPIRADA",
            observacao:
              "Bloqueio temporário expirado automaticamente por falta de pagamento.",
          },
        });
      }

      const conflitos = await tx.reserva.findMany({
        where: {
          ...whereReservaBloqueante(inicio, fim, agora),
          quadraId: data.quadraId,
        },
        select: { id: true, inicio: true, fim: true, status: true },
        orderBy: { inicio: "asc" },
      });

      if (conflitos.length) return { conflitos, reserva: null };

      const reserva = await tx.reserva.create({
        data,
        include: includeDetalhes,
      });
      return { conflitos: [], reserva };
    });
  }

  listarIntervalosBloqueados(quadraId: number, inicio: Date, fim: Date) {
    return prisma.reserva.findMany({
      where: {
        ...whereReservaBloqueante(inicio, fim),
        quadraId,
      },
      select: { inicio: true, fim: true, status: true },
      orderBy: { inicio: "asc" },
    });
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
