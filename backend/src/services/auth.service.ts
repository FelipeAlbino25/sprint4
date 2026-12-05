import { UsuarioRepository } from "../repositories/usuario.repository.js";

export type PerfilUsuario = "ADMINISTRADOR" | "PROPRIETARIO" | "PRATICANTE";

export interface UsuarioAutenticado {
  id: number;
  nomeUsuario: string;
  nome: string;
  perfil: string;
  ativo: boolean;
  statusAprovacao: string | null;
}

export class AuthService {
  constructor(private usuarios = new UsuarioRepository()) {}

  async login(nomeUsuario?: string, senha?: string): Promise<UsuarioAutenticado> {
    const loginLimpo = typeof nomeUsuario === "string" ? nomeUsuario.trim() : "";
    const senhaInformada = typeof senha === "string" ? senha : "";

    if (!loginLimpo || !senhaInformada) {
      throw Object.assign(
        new Error("Informe o nome de usuário e a senha"),
        { status: 400 },
      );
    }

    const usuario = await this.usuarios.buscarPorNomeUsuario(loginLimpo);

    if (!usuario || usuario.senha !== senhaInformada) {
      throw Object.assign(
        new Error("Nome de usuário ou senha incorreto"),
        { status: 401 },
      );
    }

    if (!usuario.ativo) {
      throw Object.assign(
        new Error("Cadastro inativo. Entre em contato com o administrador."),
        { status: 403 },
      );
    }

    if (usuario.perfil === "PROPRIETARIO") {
      if (usuario.statusAprovacao === "PENDENTE_APROVACAO") {
        throw Object.assign(
          new Error(
            "Cadastro aguarda aprovação. Proprietários pendentes não têm acesso às funcionalidades de gestão.",
          ),
          { status: 403 },
        );
      }

      if (usuario.statusAprovacao === "REJEITADO") {
        throw Object.assign(
          new Error(
            "Cadastro rejeitado. Proprietários rejeitados não têm acesso às funcionalidades de gestão.",
          ),
          { status: 403 },
        );
      }

      if (usuario.statusAprovacao !== "APROVADO") {
        throw Object.assign(
          new Error("Cadastro de proprietário não aprovado."),
          { status: 403 },
        );
      }
    }

    return {
      id: usuario.id,
      nomeUsuario: usuario.nomeUsuario,
      nome: usuario.nome,
      perfil: usuario.perfil,
      ativo: usuario.ativo,
      statusAprovacao: usuario.statusAprovacao,
    };
  }
}

