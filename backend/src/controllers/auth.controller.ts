import type { Request, Response, NextFunction } from "express";
import { AuthService } from "../services/auth.service.js";

const service = new AuthService();

export class AuthController {
  static async login(req: Request, res: Response, next: NextFunction) {
    try {
      const usuario = await service.login(
        req.body?.nomeUsuario,
        req.body?.senha,
      );
      res.json(usuario);
    } catch (e) {
      next(e);
    }
  }
}

