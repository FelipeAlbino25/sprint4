import { prisma } from "../lib/prisma.js";
export class ReservaRepository {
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
