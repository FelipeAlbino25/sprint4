import { prisma } from "../lib/prisma.js";
import type { Prisma } from "../generated/prisma/client.js";

export class AuditoriaRepository {
  registrar(evento: string, quadraId?: number, detalhes?: Prisma.InputJsonValue) {
    return prisma.registroOperacao.create({
      data: { evento, quadraId, detalhes },
    });
  }
}
