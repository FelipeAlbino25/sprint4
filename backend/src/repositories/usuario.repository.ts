import { prisma } from "../lib/prisma.js";

export class UsuarioRepository {
  buscarPorNomeUsuario(nomeUsuario: string) {
    return prisma.usuario.findUnique({ where: { nomeUsuario } });
  }
}

