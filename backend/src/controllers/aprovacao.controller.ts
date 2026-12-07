
import type { Request, Response, NextFunction } from "express";
import { AprovacaoService } from "../services/aprovacao.service.js";
import { AuthService } from "../services/auth.service.js";

const service = new AprovacaoService();
const authService = new AuthService();

async function verificarAdministrador(req: Request) {
  const authorization = req.headers.authorization;

  if (!authorization?.startsWith("Basic ")) {
    throw Object.assign(
      new Error("Autenticação necessária."),
      { status: 401 }
    );
  }

  const credenciais = Buffer.from(
    authorization.slice(6), "base64"
  ).toString("utf8");

  const separador = credenciais.indexOf(":");

  if (separador < 0) {
    throw Object.assign(
      new Error("Credenciais inválidas."),
      { status: 401 }
    );
  }

  const usuario = await authService.login(
    credenciais.slice(0, separador),
    credenciais.slice(separador + 1)
  );

  if (usuario.perfil !== "ADMINISTRADOR") {
    throw Object.assign(
      new Error("Acesso restrito ao administrador."),
      { status: 403 }
    );
  }

  return usuario.id;
}

export class AprovacaoController {
  static async listarPendentes(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      await verificarAdministrador(req);
      res.json(await service.listarPendentes());
    } catch (e) {
      next(e);
    }
  }

  static async aprovar(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const administradorId =
        await verificarAdministrador(req);

      res.json(
        await service.aprovar(
          administradorId,
          req.body.tipo,
          Number(req.params.id)
        )
      );
    } catch (e) {
      next(e);
    }
  }

  static async rejeitar(
    req: Request,
    res: Response,
    next: NextFunction
  ) {
    try {
      const administradorId =
        await verificarAdministrador(req);

      res.json(
        await service.rejeitar(
          administradorId,
          req.body.tipo,
          Number(req.params.id),
          req.body.justificativa
        )
      );
    } catch (e) {
      next(e);
    }
  }
}
