import { Router } from "express";
import { QuadraController } from "../controllers/quadra.controller.js";
export const quadraRoutes = Router();
quadraRoutes.get("/esportes", QuadraController.esportes);
quadraRoutes.get("/", QuadraController.listar);
quadraRoutes.post("/", QuadraController.criar);
quadraRoutes.put("/:id", QuadraController.editar);
quadraRoutes.patch("/:id/inativar", QuadraController.inativar);
quadraRoutes.delete("/:id", QuadraController.excluir);
