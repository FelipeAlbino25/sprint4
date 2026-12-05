import express from "express";
import { pino } from "pino";
import { pinoHttp } from "pino-http";
import { quadraRoutes } from "./routes/quadra.routes.js";
import { authRoutes } from "./routes/auth.routes.js";
import { reservaRoutes } from "./routes/reserva.routes.js";
const logger = pino(); const app = express();
app.use(pinoHttp({ logger })); app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/quadras", quadraRoutes);
app.use("/api/reservas", reservaRoutes);
app.use((error: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  const err = error as Error & { status?: number }; logger.error(err);
  res.status(err.status ?? 500).json({ error: err.message ?? "Erro interno" });
});
const port = Number(process.env.PORT ?? 3000);
app.listen(port, () => logger.info({ port }, "API iniciada"));
