
import { Router } from "express";
import { AprovacaoController } from "../controllers/aprovacao.controller.js";

const router = Router();

router.get(
  "/pendentes",
  AprovacaoController.listarPendentes
);

router.patch(
  "/:id/aprovar",
  AprovacaoController.aprovar
);

router.patch(
  "/:id/rejeitar",
  AprovacaoController.rejeitar
);

export default router;
