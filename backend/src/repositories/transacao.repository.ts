import { prisma } from "../lib/prisma.js";
import type { Prisma } from "../generated/prisma/client.js";

export class TransacaoRepository {
  buscarPagamentoPorReserva(reservaId: number) {
    return prisma.transacaoFinanceira.findFirst({
      where: {
        reservaId,
        tipo: "PAGAMENTO",
      },
      orderBy: { criadoEm: "desc" },
    });
  }

  salvar(data: Prisma.TransacaoFinanceiraUncheckedCreateInput) {
    return prisma.transacaoFinanceira.create({
      data,
    });
  }
}
