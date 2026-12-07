import type { Request, Response, NextFunction } from "express";
import { GatewayPagamentoMock } from "../external/gateway-pagamento.js";
import { ServicoNotificacaoMock } from "../external/notificacao.js";
import { ReservaService } from "../services/reserva.service.js";

const service = new ReservaService(
  undefined,
  undefined,
  undefined,
  undefined,
  new GatewayPagamentoMock(),
  new ServicoNotificacaoMock(),
);

function lerProprietarioId(req: Request): number {
  const bruto = req.body?.proprietarioId ?? req.query?.proprietarioId ?? 1;
  const id = Number(bruto);
  return Number.isInteger(id) && id > 0 ? id : 1;
}

export class ReservaController {
  static async criar(req: Request, res: Response, next: NextFunction) {
    try {
      const resultado = await service.criar({
        praticanteId: req.body?.praticanteId,
        quadraId: req.body?.quadraId,
        esporteId: req.body?.esporteId,
        data: req.body?.data,
        horarios: req.body?.horarios,
      });
      res.status(201).json(resultado);
    } catch (e) {
      next(e);
    }
  }

  static async listar(req: Request, res: Response, next: NextFunction) {
    try {
      const proprietarioId = lerProprietarioId(req);
      const resultado = await service.listar(proprietarioId, {
        quadraId:
          typeof req.query.quadraId === "string"
            ? req.query.quadraId
            : undefined,
        status:
          typeof req.query.status === "string" ? req.query.status : undefined,
        dataInicio:
          typeof req.query.dataInicio === "string"
            ? req.query.dataInicio
            : undefined,
        dataFim:
          typeof req.query.dataFim === "string" ? req.query.dataFim : undefined,
      });
      res.json(resultado);
    } catch (e) {
      next(e);
    }
  }

  static async detalhar(req: Request, res: Response, next: NextFunction) {
    try {
      const proprietarioId = lerProprietarioId(req);
      const resultado = await service.buscarDetalhes(
        proprietarioId,
        Number(req.params.id),
      );
      res.json(resultado);
    } catch (e) {
      next(e);
    }
  }

  static async confirmar(req: Request, res: Response, next: NextFunction) {
    try {
      const proprietarioId = lerProprietarioId(req);
      const resultado = await service.confirmar(
        proprietarioId,
        Number(req.params.id),
      );
      res.json(resultado);
    } catch (e) {
      next(e);
    }
  }

  static async recusar(req: Request, res: Response, next: NextFunction) {
    try {
      const proprietarioId = lerProprietarioId(req);
      const resultado = await service.recusar(
        proprietarioId,
        Number(req.params.id),
        req.body?.justificativa,
      );
      res.json(resultado);
    } catch (e) {
      next(e);
    }
  }

  static async cancelar(req: Request, res: Response, next: NextFunction) {
    try {
      const proprietarioId = lerProprietarioId(req);
      const resultado = await service.cancelar(
        proprietarioId,
        Number(req.params.id),
        req.body?.justificativa,
      );
      res.json(resultado);
    } catch (e) {
      next(e);
    }
  }
}
