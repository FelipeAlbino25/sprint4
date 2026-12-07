-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Reserva" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "quadraId" INTEGER NOT NULL,
    "praticanteId" INTEGER,
    "inicio" DATETIME NOT NULL,
    "fim" DATETIME NOT NULL,
    "valorTotal" DECIMAL NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'AGUARDANDO_PAGAMENTO',
    "justificativa" TEXT,
    "esporteId" INTEGER,
    "expiraEm" DATETIME,
    "criadoEm" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Reserva_quadraId_fkey" FOREIGN KEY ("quadraId") REFERENCES "Quadra" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Reserva_esporteId_fkey" FOREIGN KEY ("esporteId") REFERENCES "Esporte" ("id") ON DELETE RESTRICT ON UPDATE CASCADE,
    CONSTRAINT "Reserva_praticanteId_fkey" FOREIGN KEY ("praticanteId") REFERENCES "Usuario" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);
INSERT INTO "new_Reserva" ("atualizadoEm", "criadoEm", "fim", "id", "inicio", "justificativa", "praticanteId", "quadraId", "status", "valorTotal") SELECT "atualizadoEm", "criadoEm", "fim", "id", "inicio", "justificativa", "praticanteId", "quadraId", "status", "valorTotal" FROM "Reserva";
DROP TABLE "Reserva";
ALTER TABLE "new_Reserva" RENAME TO "Reserva";
CREATE INDEX "Reserva_quadraId_inicio_status_idx" ON "Reserva"("quadraId", "inicio", "status");
CREATE INDEX "Reserva_praticanteId_idx" ON "Reserva"("praticanteId");
CREATE INDEX "Reserva_status_idx" ON "Reserva"("status");
CREATE INDEX "Reserva_esporteId_idx" ON "Reserva"("esporteId");
CREATE INDEX "Reserva_status_expiraEm_idx" ON "Reserva"("status", "expiraEm");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
