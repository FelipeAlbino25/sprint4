import { prisma } from "../lib/prisma.js";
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
          status: { notIn: ["CANCELADA", "RECUSADA"] },
        },
      })) > 0
    );
  }
}
