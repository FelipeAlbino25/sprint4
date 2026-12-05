import { prisma } from "../lib/prisma.js";
import type { Prisma } from "../generated/prisma/client.js";

export class NotificacaoRepository {
  salvar(data: Prisma.NotificacaoUncheckedCreateInput) {
    return prisma.notificacao.create({
      data,
    });
  }
}
