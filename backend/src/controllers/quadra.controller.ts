import type { Request, Response, NextFunction } from "express";
import { GeolocalizacaoMock } from "../external/geolocalizacao.js";
import { QuadraService, type FiltrosCatalogo } from "../services/quadra.service.js";
const service = new QuadraService(
  undefined,
  undefined,
  undefined,
  new GeolocalizacaoMock(),
);
export class QuadraController {
  static async listar(req: Request, res: Response, next: NextFunction) {
    try {
      res.json(await service.listar(Number(req.query.proprietarioId ?? 1)));
    } catch (e) {
      next(e);
    }
  }
  static async esportes(_req: Request, res: Response, next: NextFunction) {
    try {
      res.json(await service.listarEsportes());
    } catch (e) {
      next(e);
    }
  }
  static async catalogo(req: Request, res: Response, next: NextFunction) {
    try {
      res.json(
        await service.listarCatalogo(req.query as unknown as FiltrosCatalogo),
      );
    } catch (e) {
      next(e);
    }
  }
  static async detalheCatalogo(req: Request, res: Response, next: NextFunction) {
    try {
      res.json(
        await service.detalharCatalogo(
          Number(req.params.id),
          typeof req.query.data === "string" ? req.query.data : undefined,
        ),
      );
    } catch (e) {
      next(e);
    }
  }
  static async criar(req: Request, res: Response, next: NextFunction) {
    try {
      res
        .status(201)
        .json(
          await service.criar(Number(req.body.proprietarioId ?? 1), req.body),
        );
    } catch (e) {
      next(e);
    }
  }
  static async editar(req: Request, res: Response, next: NextFunction) {
    try {
      res.json(
        await service.editar(
          Number(req.body.proprietarioId ?? 1),
          Number(req.params.id),
          req.body,
        ),
      );
    } catch (e) {
      next(e);
    }
  }
  static async inativar(req: Request, res: Response, next: NextFunction) {
    try {
      res.json(
        await service.inativar(
          Number(req.body.proprietarioId ?? req.query.proprietarioId ?? 1),
          Number(req.params.id),
        ),
      );
    } catch (e) {
      next(e);
    }
  }
  static async reativar(req: Request, res: Response, next: NextFunction) {
    try {
      res.json(
        await service.reativar(
          Number(req.body.proprietarioId ?? req.query.proprietarioId ?? 1),
          Number(req.params.id),
        ),
      );
    } catch (e) {
      next(e);
    }
  }
  static async excluir(req: Request, res: Response, next: NextFunction) {
    try {
      await service.excluir(
        Number(req.query.proprietarioId ?? 1),
        Number(req.params.id),
      );
      res.status(204).end();
    } catch (e) {
      next(e);
    }
  }
}
