# PT.03 — Reserva avulsa

**Ator:** Praticante
**Status:** implementado (2026-12-07)
**Requisitos relacionados:** [PT.01] catálogo de quadras, [PR.02] horários disponíveis, [PR.03] gestão de reservas

## 1. Requisito

> COMO Praticante, EU QUERO realizar uma reserva avulsa, PARA garantir um horário na quadra escolhida.

**Pré-condições**

- **PC-1:** estar logado no sistema (perfil `PRATICANTE`).
- **PC-2:** a quadra deve estar `ATIVA` e ter o horário disponível.

**Regras de negócio**

| ID | Regra |
| --- | --- |
| RN-1 | O usuário seleciona esporte (entre os oferecidos pela quadra), data e horário. Podem ser selecionados horários consecutivos. |
| RN-2 | O sistema exibe o resumo da reserva (quadra, data, horário e valor total) antes da confirmação. |
| RN-3 | Não é possível reservar horários no passado, bloqueados ou já ocupados [RNG-6]. Em caso de conflito, o sistema informa e sugere horários alternativos. |
| RN-4 | A reserva é criada com status "Aguardando pagamento" e o horário fica bloqueado temporariamente (tempo limite a definir). |

## 2. Decisões de projeto

| Tema | Decisão | Motivo |
| --- | --- | --- |
| Identidade (PC-1) | `praticanteId` vem da sessão em `localStorage` e é enviado no body. | O mock não tem middleware de autenticação; o backend valida existência, perfil e situação do praticante. |
| Esporte (RN-1) | Novo campo `Reserva.esporteId` (opcional). | A reserva não registrava o esporte escolhido; opcional preserva as reservas antigas. |
| Bloqueio temporário (RN-4) | Novo campo `Reserva.expiraEm`, preenchido com 30 minutos após a criação. | O status `AGUARDANDO_PAGAMENTO` já bloqueia o horário; faltava o prazo. |
| Expiração | Status `EXPIRADA`: expiração preguiçosa nas operações de listagem/criação e ignorada nas consultas de disponibilidade. | Não há job agendado no mock; evita manter o horário bloqueado para sempre. |
| "Bloqueados" (RN-3) | Reserva ativa ou bloqueio temporário de pagamento (`BLOQUEIO_TEMPORARIO`). | Não existe modelo de bloqueio manual do proprietário no schema; se PR.02 criar, é incluir na mesma consulta. |
| Preço | `horas × Quadra.precoHora`. | É a única fonte de preço existente (não há preço por esporte). |
| Grade de horários | 08:00–22:00 em slots de 1 hora. | Mesma grade usada em PT.01; `funcionamento` é texto livre e pertence a PR.02. |
| Pagamento | Fora do escopo. A reserva permanece `AGUARDANDO_PAGAMENTO` até pagar (futuro) ou expirar. | Não há gateway de cobrança, só reembolso simulado. |
| UI | Painel de reserva dentro do drawer de detalhe da quadra. | O frontend não usa roteador; o drawer é o ponto de seleção da quadra. |

## 3. Modelo de dados

`backend/prisma/schema.prisma` (migração `pt03_reserva_avulsa`):

```prisma
model Reserva {
  // ...campos existentes
  esporteId Int?
  expiraEm  DateTime?
  esporte   Esporte? @relation(fields: [esporteId], references: [id], onDelete: Restrict)
  @@index([esporteId])
  @@index([status, expiraEm])
}

model Esporte {
  // ...campos existentes
  reservas Reserva[]
}
```

- `esporteId` e `expiraEm` são nulos para reservas anteriores à migração.
- Reserva pendente com `expiraEm` nulo continua bloqueando (sem prazo conhecido).

## 4. API

### 4.1 `POST /api/reservas`

```json
{
  "praticanteId": 3,
  "quadraId": 1,
  "esporteId": 1,
  "data": "2026-12-10",
  "horarios": ["18:00", "19:00"]
}
```

Resposta `201`:

```json
{
  "reserva": { "id": 8, "status": "AGUARDANDO_PAGAMENTO", "expiraEm": "...", "esporte": { "id": 1, "nome": "Tênis" } },
  "resumo": {
    "quadraId": 1, "quadraNome": "...", "esporteId": 1, "esporteNome": "Tênis",
    "data": "2026-12-10", "inicio": "18:00", "fim": "20:00",
    "horas": 2, "precoHora": 100, "valorTotal": 200
  },
  "mensagem": "Reserva criada com sucesso. Aguardando pagamento até 22:46.",
  "notificacao": { "registrada": true, "titulo": "Reserva criada", "mensagem": "...", "envioExternoSimulado": true }
}
```

Erros:

| Status | Situação |
| --- | --- |
| `400` | Identificadores inválidos, data/horário malformados, horários não consecutivos/duplicados/fora da grade, esporte não oferecido, horário no passado. |
| `403` | Usuário inativo ou que não é praticante. |
| `404` | Praticante inexistente; quadra inexistente ou não `ATIVA` (PC-2). |
| `409` | Conflito com reserva ativa ou bloqueio temporário. Corpo inclui `detalhes.horariosConflitantes` e `detalhes.alternativas`. |

```json
{
  "error": "Os horários selecionados não estão mais disponíveis. Escolha outro horário.",
  "detalhes": {
    "horariosConflitantes": [{ "inicio": "...", "fim": "...", "status": "AGUARDANDO_PAGAMENTO" }],
    "alternativas": [{ "inicio": "17:00", "horarios": ["17:00", "18:00"] }]
  }
}
```

### 4.2 `GET /api/quadras/catalogo/:id?data=AAAA-MM-DD`

A grade passou a informar motivo e preço por slot:

```json
{ "hora": "18:00", "disponivel": false, "motivo": "BLOQUEIO_TEMPORARIO", "preco": 100 }
```

`motivo`: `null` (livre), `PASSADO`, `OCUPADO` ou `BLOQUEIO_TEMPORARIO`.

## 5. Implementação

**Backend**

- `src/repositories/reserva.repository.ts`: `whereReservaBloqueante` (ignora canceladas, recusadas, expiradas e pendentes vencidas), `expirarVencidas`, `criarComBloqueio` (transação: expira, verifica sobreposição e cria) e `listarIntervalosBloqueados`.
- `src/services/reserva.service.ts`: `criar` valida praticante, quadra ativa, esporte oferecido, data, grade, consecutividade e passado; calcula o total; grava histórico, auditoria e notificação; em conflito calcula alternativas livres do mesmo dia.
- `src/controllers/reserva.controller.ts` + `src/routes/reserva.routes.ts`: `POST /api/reservas` declarado antes de `/:id`.
- `src/services/quadra.service.ts`: `detalharCatalogo` marca slots passados/ocupados/bloqueados e inclui o preço.
- `src/server.ts`: middleware de erro passa a devolver `detalhes` quando presente.
- Regra de sobreposição: `inicio < novoFim && fim > novoInicio`.

**Frontend**

- `src/components/catalog/BookingPanel.tsx`: seleção de esporte, data, slots consecutivos, resumo com total, confirmação, sucesso e alternativas em caso de conflito.
- `src/components/catalog/CourtDetailDrawer.tsx`: recebe o usuário, recarrega a grade por data e embute o painel.
- `src/pages/PractitionerCatalog.tsx`: passa a sessão ao drawer.
- `src/pages/OwnerReservations.tsx`: rótulo, badge e filtro do status `EXPIRADA`.
- `src/lib/api.ts`: `ApiError` com `status` e `detalhes` do corpo de erro.

## 6. Suposições e pontos em aberto

- Tempo de bloqueio: **30 minutos** (constante `TEMPO_BLOQUEIO_MINUTOS`).
- O pagamento e a transição para `AGUARDANDO_CONFIRMACAO`/`CONFIRMADA` pertencem a um requisito futuro.
- Tela "Minhas reservas" do praticante não faz parte deste requisito.
- Bloqueios manuais de horário pelo proprietário exigiriam um modelo próprio (ex.: `BloqueioHorario`) e não foram criados.

## 7. Validação realizada

- `npx tsc --noEmit` no backend e `npx tsc -b` no frontend sem erros; `oxlint` sem novos avisos nos arquivos alterados.
- Cenários executados contra a API local: criação com 1 e 2 horários, conflito `409` com alternativas, data passada `400`, horários não consecutivos `400`, esporte não oferecido `400`, slot bloqueado no detalhe, expiração liberando o horário e marcando a reserva como `EXPIRADA`.
