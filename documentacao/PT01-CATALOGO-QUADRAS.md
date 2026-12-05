# PT.01 — Catálogo de quadras com busca e filtros

**Ator:** Praticante
**Status:** implementado (2026-12-05)
**Requisitos relacionados:** [PR.01] dados da quadra, [PR.02] horários disponíveis, [PT.07] avaliações

## 1. Requisito

> COMO Praticante, EU QUERO consultar o catálogo de quadras com busca e filtros, PARA encontrar rapidamente uma quadra disponível.

**Pré-condição**

- **PC-1:** estar logado no sistema (perfil `PRATICANTE`).

**Regras de negócio**

| ID | Regra |
| --- | --- |
| RN-1 | A busca por palavra-chave considera nome da quadra, bairro e cidade. |
| RN-2 | Os filtros disponíveis são esporte, localização (cidade ou raio de distância), faixa de preço e disponibilidade (data e horário). |
| RN-3 | A lista pode ser ordenada por distância, preço ou avaliação. |
| RN-4 | Se o usuário não permitir o acesso à localização, ele deve informar a cidade manualmente. |
| RN-5 | Ao selecionar uma quadra, o sistema apresenta os dados cadastrados em [PR.01] — fotos, endereço, horário de funcionamento, política de cancelamento e regras de uso, quando informadas — além das avaliações [PT.07] e dos horários disponíveis [PR.02]. |

## 2. Decisões de projeto

| Tema | Decisão | Motivo |
| --- | --- | --- |
| Avaliações (RN-3/RN-5) | **Stub.** Não há modelo `Avaliacao` no schema. `ordenar=avaliacao` responde `400` explicativo e o detalhe exibe "Ainda sem avaliações". | PT.07 ainda não foi especificado; não inventar dados de avaliação. |
| Bairro/Cidade (RN-1/RN-2) | **Campos estruturados** `bairro` e `cidade` em `Quadra`, com índice em `cidade`. | `endereco` é texto livre; parsear seria frágil. |
| Disponibilidade (RN-2) | **Checagem simples de conflito** com `Reserva` e grade padrão 08:00–22:00. | `funcionamento` é texto livre hoje; estruturação por dia/hora pertence a PR.02. |
| Catálogo | Apenas quadras com `status = ATIVA`. | Quadras pendentes/inativas não são reserváveis. |
| Autenticação | Mantida a abordagem do mock: sessão em `localStorage`; a API não valida token. PC-1 é garantida pelo fluxo de tela. | Não há middleware de autenticação no projeto; fora do escopo deste requisito. |
| Detalhe (RN-5) | Drawer/modal na própria página do catálogo. | O frontend não usa roteador. |

## 3. Modelo de dados

Alterações em `backend/prisma/schema.prisma` (nova migração nomeada):

```prisma
model Quadra {
  // ...campos existentes
  bairro String @default("")
  cidade String @default("")

  @@index([cidade])
}
```

- `@default("")` evita falha da migração em tabela com dados existentes no SQLite.
- Quadras antigas sem bairro/cidade continuam aparecendo em buscas por nome até serem editadas.
- O formulário do proprietário (`frontend/src/pages/OwnerDashboard.tsx`) passa a coletar **Bairro** e **Cidade**, e `QuadraService.validar` exige ambos na criação.

## 4. API

Rotas em `backend/src/routes/quadra.routes.ts`; `/catalogo` deve ser declarado **antes** de `/:id`.

| Método | Caminho | Função |
| --- | --- | --- |
| `GET` | `/api/quadras/catalogo` | Lista/busca quadras ativas com filtros e ordenação |
| `GET` | `/api/quadras/catalogo/:id` | Detalhe público da quadra + horários do dia |

### 4.1 `GET /api/quadras/catalogo`

| Parâmetro | Tipo | Regra |
| --- | --- | --- |
| `q` | string | Busca case-insensitive em `nome`, `bairro`, `cidade` (RN-1) |
| `esporteId` | int | Filtra por esporte associado |
| `cidade` | string | Filtra por cidade exata (case-insensitive) |
| `lat`, `lng` | float | Origem do usuário; necessários para distância/raio |
| `raioKm` | float > 0 | Exige `lat`/`lng`; filtra por distância |
| `precoMin`, `precoMax` | number ≥ 0 | Faixa de preço por hora; `precoMin ≤ precoMax` |
| `data` | `YYYY-MM-DD` | Data desejada |
| `horaInicio`, `horaFim` | `HH:mm` | Janela desejada; exige `data`; `horaFim > horaInicio` |
| `ordenar` | `distancia` \| `preco` \| `avaliacao` | Padrão `distancia` quando há origem; senão mantém ordem por nome |

Resposta `200`:

```json
{
  "itens": [
    {
      "id": 1,
      "nome": "Arena Central — Quadra 1",
      "bairro": "Centro",
      "cidade": "São Paulo",
      "endereco": "Rua X, 100",
      "precoHora": "100.00",
      "distanciaKm": 2.3,
      "esportes": [{ "id": 1, "nome": "Tênis" }],
      "fotoPrincipal": { "url": "https://...", "formato": "JPG" },
      "disponivel": true,
      "reservasFimDeSemana": 1
    }
  ],
  "total": 1,
  "ordenacaoAplicada": "distancia"
}
```

Erros: `400` para parâmetros inválidos (data/hora malformadas, `horaFim ≤ horaInicio`, `raioKm ≤ 0`, `precoMin > precoMax`, `ordenar=avaliacao`).

### 4.2 `GET /api/quadras/catalogo/:id`

Resposta `200` (ou `404`):

```json
{
  "id": 1,
  "nome": "...",
  "endereco": "...",
  "bairro": "...",
  "cidade": "...",
  "precoHora": "100.00",
  "regrasUso": "...",
  "funcionamento": { "horario": "Segunda a domingo, 08:00 às 22:00" },
  "politicaCancelamento": { "prazoHoras": 24, "reembolsoPercentual": 100 },
  "fotos": [{ "url": "https://...", "formato": "JPG", "tamanhoBytes": 1024 }],
  "esportes": [{ "id": 1, "nome": "Tênis" }],
  "avaliacoes": [],
  "horarios": [
    { "hora": "08:00", "disponivel": true },
    { "hora": "09:00", "disponivel": false }
  ]
}
```

## 5. Regras de implementação (backend)

Camadas: `quadra.repository.ts` (consultas), `reserva.repository.ts` (conflitos), `quadra.service.ts` (regras), `quadra.controller.ts` (HTTP), `quadra.routes.ts`.

- **Filtro base:** `status = ATIVA`, com `include` de esportes e fotos.
- **Distância:** haversine (`lat/lng` da quadra × origem), calculada no service; filtrar por `raioKm` e ordenar. Quadras sem coordenadas ficam sem distância e ao final da ordenação.
- **Disponibilidade:** indisponível se existir `Reserva` sobreposta a `[data+horaInicio, data+horaFim)` com status ∉ {`CANCELADA`, `RECUSADA`}.
- **Horários do detalhe:** grade horária 08:00–22:00 do dia consultado, marcando ocupados por reservas; sem `data`, usa o dia atual.
- **Geocodificação mock:** `GeolocalizacaoMock` passa a devolver coordenadas determinísticas e distintas por endereço/cidade (tabela de cidades conhecidas + jitter por hash), para que distância e raio sejam demonstráveis.
- **Auditoria:** consultas de catálogo não geram `RegistroOperacao` (somente leitura).

## 6. Frontend

Arquivos novos:

```text
frontend/src/pages/PractitionerCatalog.tsx
frontend/src/components/catalog/CatalogFilters.tsx
frontend/src/components/catalog/CourtCard.tsx
frontend/src/components/catalog/CourtDetailDrawer.tsx
frontend/src/hooks/useCatalog.ts
```

Alterados: `frontend/src/App.tsx` (perfil `PRATICANTE` passa a renderizar `PractitionerCatalog`; `ADMINISTRADOR` mantém `ProfilePortal`), `frontend/src/types/models.ts`, `frontend/src/pages/OwnerDashboard.tsx` (campos bairro/cidade).

Fluxos:

1. **Busca e filtros** — campo de busca; esporte (via `GET /api/quadras/esportes`); cidade manual; preço mín/máx; data + janela; ordenação; botão limpar.
2. **Localização (RN-4)** — botão "Usar minha localização" chama `navigator.geolocation.getCurrentPosition`. Em sucesso, habilita `raioKm`. Em erro/negado, exibe aviso e mantém a cidade manual como entrada obrigatória.
3. **Resultados** — grid responsivo de `CourtCard` (foto, nome, bairro/cidade, chips de esporte, preço/h, distância, disponibilidade) com estados de carregando, vazio e erro.
4. **Detalhe (RN-5)** — drawer com galeria de fotos, endereço, funcionamento, política de cancelamento, regras de uso, bloco de avaliações (stub) e grade de horários do dia.

Componentes e tokens existentes (`Button`, `Field`, `Input`, `Select`, `IconButton`, `Sidebar`, design system em `DESIGN.md`) devem ser reutilizados; sem novo "mundo visual".

## 7. Dados de demonstração (seed)

- 8–12 quadras `ATIVA` variadas (bairros/cidades, esportes, preços, coordenadas).
- Fotos reais de quadras servidas localmente em `frontend/public/courts/` (créditos em `CREDITS.md`); o seed reconcilia as fotos das quadras de demonstração a cada execução.
- Reservas de exemplo para exercitar o filtro de disponibilidade e a grade do detalhe.
- Praticante já existente: `praticante` / `prat123`.

## 8. Casos de borda

- Sem `lat/lng`: distância e raio indisponíveis; cidade é o caminho de localização.
- Nenhum resultado: mensagem com ação "limpar filtros".
- Quadra sem fotos: placeholder visual no card e no detalhe.
- Reserva atravessando a janela consultada: quadra considerada indisponível.
- Data sem horário ou horário sem data: `400`.
- Fuso horário: datas interpretadas no fuso local do servidor; reservas comparadas como `Date`.

## 9. Critérios de aceite

- [ ] `GET /api/quadras/catalogo` retorna apenas quadras ativas.
- [ ] Busca por nome, bairro e cidade funciona isoladamente e combinada.
- [ ] Filtros de esporte, cidade, faixa de preço e data/hora funcionam combinados.
- [ ] Ordenação por distância e preço funciona; `avaliacao` responde erro explicativo.
- [ ] Raio de distância filtra corretamente quando há coordenadas.
- [ ] Negar geolocalização mantém a busca por cidade utilizável (RN-4).
- [ ] Detalhe exibe fotos, endereço, funcionamento, política, regras, avaliações (stub) e horários (RN-5).
- [ ] Estados de carregando, vazio e erro visíveis em todas as listas.
- [ ] Layout responsivo (desktop, tablet, mobile) com os breakpoints existentes.
- [ ] `npm run build --workspaces` e `npm run lint -w frontend` sem erros.

## 10. Fora de escopo

- Avaliações reais (PT.07) e fluxo de reserva (PR.02).
- Autenticação/autorização por token; estruturação do funcionamento por dia/hora.
- Paginação do catálogo, upload de imagens e notificações.

## 11. Riscos e suposições

- A grade 08:00–22:00 pode divergir do texto livre de funcionamento até PR.02.
- Coordenadas mockadas não representam endereços reais; distâncias são apenas demonstráveis.
- Quadras antigas sem bairro/cidade dependem de edição para aparecer nos filtros de localização.

## 12. Registro de implementação

### Migração

- `backend/prisma/migrations/20261205194433_adicionar_bairro_cidade/` — adiciona `bairro`, `cidade` (default `""`) e índice em `cidade`.

### Endpoints entregues

| Método | Caminho | Observação |
| --- | --- | --- |
| `GET` | `/api/quadras/catalogo` | Filtros combináveis; `ordenar=avaliacao` responde `400` (stub PT.07); `ordenar=distancia` sem origem mantém ordem alfabética |
| `GET` | `/api/quadras/catalogo/:id` | Aceita `?data=AAAA-MM-DD` para a grade de horários; retorna `404` se a quadra não estiver ativa |

### Arquivos principais

- Backend: `src/services/quadra.service.ts` (regras), `src/controllers/quadra.controller.ts`, `src/routes/quadra.routes.ts`, `src/repositories/quadra.repository.ts`, `src/repositories/reserva.repository.ts`, `src/external/geolocalizacao.ts` (coordenadas determinísticas por cidade/endereço + haversine).
- Seed: `prisma/seed.ts` (8 quadras ativas, esportes, fotos e 3 reservas para amanhã).
- Frontend: `src/pages/PractitionerCatalog.tsx`, `src/components/catalog/*`, `src/hooks/useCatalog.ts`, `src/App.tsx`, `src/types/models.ts`.
- Página do praticante organizada em seções: hero de busca, "Quadras disponíveis perto de você" (uma linha de cards expansível), "Populares este fim de semana" (ordenado por `reservasFimDeSemana`, contagem real de reservas do sábado/domingo) e "Buscar por esporte" (cards clicáveis que aplicam o filtro).
- Proprietário: campos Bairro/Cidade em `src/pages/OwnerDashboard.tsx` e validação na criação.

### Verificações executadas

- `npm run build --workspaces` e `npm run lint -w frontend` (só permanece o warning pré-existente do `OwnerDashboard`).
- Seed executado com sucesso.
- Smoke tests via `curl`: busca por nome/bairro/cidade (inclusive sem acento), filtros de esporte/cidade/preço, raio de distância, ordenação por preço, disponibilidade excluindo quadras reservadas, detalhe com horários ocupados, `400` para parâmetros inválidos e `404` para quadra inexistente.
- Criação/exclusão de quadra pelo proprietário com bairro/cidade e geocodificação por cidade.

### Limitações

- A interface não foi validada visualmente em navegador neste ambiente; o layout segue os padrões e breakpoints do design system existente.
- A opção "Melhor avaliação" aparece desabilitada no filtro até PT.07.
