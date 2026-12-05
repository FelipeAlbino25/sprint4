-- CreateTable
CREATE TABLE "Quadra" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "proprietarioId" INTEGER NOT NULL,
    "nome" TEXT NOT NULL,
    "endereco" TEXT NOT NULL,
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

-- CreateTable
CREATE TABLE "Esporte" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "nome" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "QuadraEsporte" (
    "quadraId" INTEGER NOT NULL,
    "esporteId" INTEGER NOT NULL,

    PRIMARY KEY ("quadraId", "esporteId"),
    CONSTRAINT "QuadraEsporte_quadraId_fkey" FOREIGN KEY ("quadraId") REFERENCES "Quadra" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "QuadraEsporte_esporteId_fkey" FOREIGN KEY ("esporteId") REFERENCES "Esporte" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Foto" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "formato" TEXT NOT NULL,
    "tamanhoBytes" INTEGER NOT NULL,
    "url" TEXT NOT NULL,
    "quadraId" INTEGER NOT NULL,
    CONSTRAINT "Foto_quadraId_fkey" FOREIGN KEY ("quadraId") REFERENCES "Quadra" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Reserva" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "quadraId" INTEGER NOT NULL,
    "inicio" DATETIME NOT NULL,
    "fim" DATETIME NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'PENDENTE',
    "criadoEm" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Reserva_quadraId_fkey" FOREIGN KEY ("quadraId") REFERENCES "Quadra" ("id") ON DELETE RESTRICT ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "RegistroOperacao" (
    "id" INTEGER NOT NULL PRIMARY KEY AUTOINCREMENT,
    "evento" TEXT NOT NULL,
    "detalhes" JSONB,
    "quadraId" INTEGER,
    "criadoEm" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateIndex
CREATE INDEX "Quadra_proprietarioId_idx" ON "Quadra"("proprietarioId");

-- CreateIndex
CREATE INDEX "Quadra_status_idx" ON "Quadra"("status");

-- CreateIndex
CREATE UNIQUE INDEX "Esporte_nome_key" ON "Esporte"("nome");

-- CreateIndex
CREATE INDEX "Foto_quadraId_idx" ON "Foto"("quadraId");

-- CreateIndex
CREATE INDEX "Reserva_quadraId_inicio_status_idx" ON "Reserva"("quadraId", "inicio", "status");

-- CreateIndex
CREATE INDEX "RegistroOperacao_quadraId_criadoEm_idx" ON "RegistroOperacao"("quadraId", "criadoEm");
