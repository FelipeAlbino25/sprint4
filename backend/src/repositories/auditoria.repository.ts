import { prisma } from "../lib/prisma.js";
export class AuditoriaRepository {
  registrar(evento: string, quadraId?: number) { return prisma.registroOperacao.create({ data: { evento, quadraId } }); }
}
