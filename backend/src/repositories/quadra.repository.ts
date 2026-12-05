import { prisma } from "../lib/prisma.js";
import type { Prisma } from "../generated/prisma/client.js";
export class QuadraRepository {
  listarDoProprietario(proprietarioId: number) {
    return prisma.quadra.findMany({
      where: { proprietarioId },
      include: { esportes: { include: { esporte: true } }, fotos: true },
    });
  }
  buscarDoProprietario(proprietarioId: number, id: number) {
    return prisma.quadra.findFirst({
      where: { id, proprietarioId },
      include: { esportes: { include: { esporte: true } }, fotos: true },
    });
  }
  salvar(data: Prisma.QuadraCreateInput) {
    return prisma.quadra.create({
      data,
      include: { esportes: { include: { esporte: true } }, fotos: true },
    });
  }
  atualizar(id: number, data: Prisma.QuadraUpdateInput) {
    return prisma.quadra.update({
      where: { id },
      data,
      include: { esportes: { include: { esporte: true } }, fotos: true },
    });
  }
  excluir(id: number) {
    return prisma.quadra.delete({ where: { id } });
  }
  listarEsportes() {
    return prisma.esporte.findMany({ orderBy: { nome: "asc" } });
  }
}
