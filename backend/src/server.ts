import express from "express";
import path from "node:path";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { pino } from "pino";
import { pinoHttp } from "pino-http";
import { quadraRoutes } from "./routes/quadra.routes.js";
import { authRoutes } from "./routes/auth.routes.js";
import { reservaRoutes } from "./routes/reserva.routes.js";
import aprovacaoRoutes from "./routes/aprovacao.routes.js";
const logger = pino({
  redact: ["req.headers.authorization"],
});
const app = express();
app.use(pinoHttp({ logger })); app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/quadras", quadraRoutes);
app.use("/api/reservas", reservaRoutes);
app.use("/api/aprovacoes", aprovacaoRoutes);
const frontendDist = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../../frontend/dist");
if (existsSync(path.join(frontendDist, "index.html"))) {
  app.use(express.static(frontendDist));
  app.use((req, res, next) => {
    if (req.method !== "GET" || req.path.startsWith("/api/")) return next();
    res.sendFile(path.join(frontendDist, "index.html"));
  });
}
app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  const err = error as Error & { status?: number; detalhes?: unknown }; logger.error(err);
  res.status(err.status ?? 500).json({
    error: err.message ?? "Erro interno",
    ...(err.detalhes != null ? { detalhes: err.detalhes } : {}),
  });
});
const port = Number(process.env.PORT ?? 3000);
app.listen(port, () => logger.info({ port }, "API iniciada"));
