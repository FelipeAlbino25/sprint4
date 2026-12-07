import { Router } from "express";
import { ReservaController } from "../controllers/reserva.controller.js";

export const reservaRoutes = Router();

reservaRoutes.post("/", ReservaController.criar);
reservaRoutes.get("/", ReservaController.listar);
reservaRoutes.get("/:id", ReservaController.detalhar);
reservaRoutes.patch("/:id/confirmar", ReservaController.confirmar);
reservaRoutes.patch("/:id/recusar", ReservaController.recusar);
reservaRoutes.patch("/:id/cancelar", ReservaController.cancelar);
