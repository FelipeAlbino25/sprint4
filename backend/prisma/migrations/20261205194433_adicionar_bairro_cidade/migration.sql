-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Quadra" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "proprietarioId" INTEGER NOT NULL,
    "nome" TEXT NOT NULL,
    "endereco" TEXT NOT NULL,
    "bairro" TEXT NOT NULL DEFAULT '',
    "cidade" TEXT NOT NULL DEFAULT '',
    "latitude" REAL,
    "longitude" REAL,
    "precoHora" DECIMAL NOT NULL,
    "regrasUso" TEXT NOT NULL,
    "funcionamento" JSONB NOT NULL,
    "politicaCancelamento" JSONB NOT NULL,
    "modoConfirmacao" TEXT NOT NULL DEFAULT 'AUTOMATICA',
    "status" TEXT NOT NULL DEFAULT 'PENDENTE_APROVACAO',
    "criadoEm" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "atualizadoEm" DATETIME NOT NULL
);
INSERT INTO "new_Quadra" ("atualizadoEm", "criadoEm", "endereco", "funcionamento", "id", "latitude", "longitude", "modoConfirmacao", "nome", "politicaCancelamento", "precoHora", "proprietarioId", "regrasUso", "status") SELECT "atualizadoEm", "criadoEm", "endereco", "funcionamento", "id", "latitude", "longitude", "modoConfirmacao", "nome", "politicaCancelamento", "precoHora", "proprietarioId", "regrasUso", "status" FROM "Quadra";
DROP TABLE "Quadra";
ALTER TABLE "new_Quadra" RENAME TO "Quadra";
CREATE INDEX "Quadra_proprietarioId_idx" ON "Quadra"("proprietarioId");
CREATE INDEX "Quadra_status_idx" ON "Quadra"("status");
CREATE INDEX "Quadra_cidade_idx" ON "Quadra"("cidade");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
