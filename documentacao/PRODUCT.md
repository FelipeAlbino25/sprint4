# Product


## Platform

web

## Users

Proprietário de quadras esportivas é o usuário principal: precisa cadastrar, organizar e manter o catálogo das suas quadras em um painel único. Administrador e Praticante existem como perfis secundários do mock (aprovação/moderação e busca/reserva), mas os fluxos de tela implementados hoje priorizam o proprietário.

## Product Purpose

MultiCourts é um mock acadêmico de plataforma para gerenciamento de quadras esportivas. Ele existe para demonstrar requisitos funcionais de ponta a ponta — tela, API HTTP e persistência local — e tem sucesso quando um fluxo do requisito pode ser executado e verificado do início ao fim, sem depender de infraestrutura de produção.

## Positioning

Para um proprietário de quadras (ou um time avaliando um mock acadêmico) que precisa demonstrar requisitos funcionais, MultiCourts é uma aplicação web de gestão de quadras que transforma cada requisito em um fluxo completo e verificável (UI + API + banco), diferente de protótipos visuais que não persistem dados.

## Operating Context

- Uso em demonstração local: API em `http://localhost:3000` e frontend em `http://localhost:5173` via `npm run dev`.
- Monorepo npm com workspaces `backend` (Express 5, Prisma 7, SQLite) e `frontend` (React 19, TypeScript, Vite 8, Tailwind CSS 3).
- Banco SQLite local em `backend/.env` (`DATABASE_URL="file:./dev.db"`); dados de demonstração vêm de seed.
- Fluxo de desenvolvimento documentado em `documentacao/GUIA-IMPLEMENTACAO-REQUISITOS.md`: requisito → schema Prisma → rotas → backend em camadas → tela → validação.
- Design system registrado em `documentacao/DESIGN.md` (Multi Courts).

## Capabilities and Constraints

Capacidades atuais: listar, buscar, filtrar por status, cadastrar, editar, inativar e excluir quadras; ler catálogo de esportes; associar esportes e fotos (por URL) a uma quadra; bloquear exclusão quando há reservas futuras e oferecer inativação; auditar operações.

Restrições obrigatórias:

- Mock acadêmico: sem infraestrutura de produção.
- Sem autenticação/autorização reais: login e sessão simplificados, senhas comparadas em texto puro e sessão em `localStorage`; `proprietarioId` padrão `1` no backend.
- Arquitetura em camadas: HTTP → Routes → Controllers → Services → Repositories → Prisma/SQLite; controllers não acessam Prisma.
- Identidade MultiCourts preservada: nome, logo e design system atuais.
- Dados de demonstração via seed; não há rota de cadastro de esportes.
- Geolocalização mockada e fotos apenas por URL (sem upload binário).

## Brand Commitments

Nome MultiCourts; marca gráfica em grade 2×2 (componente `frontend/src/BrandMark.tsx` e `frontend/public/favicon.svg`); design system "Multi Courts" em `documentacao/DESIGN.md` com paleta verde/solar, tipografia Lexend + Plus Jakarta Sans, formas arredondadas e sombras ambientais.

## Evidence on Hand

- Implementação funcional em `backend/` e `frontend/`.
- Requisitos e contrato da API em `documentacao/GUIA-IMPLEMENTACAO-REQUISITOS.md`.
- Design system em `documentacao/DESIGN.md`.
- Usuários demo no seed (`proprietario`, `admin`, `praticante`, `proprietario_pendente`, `proprietario_rejeitado`, `inativo`).
- Ausência declarada: sem depoimentos, clientes, métricas de produção, testes automatizados ou upload real de imagens; trabalho futuro não deve fabricá-los.

## Product Principles

1. Cada requisito precisa ser demonstrável de ponta a ponta, não apenas desenhado.
2. Preservar a separação em camadas e as decisões arquiteturais já tomadas.
3. Manter o escopo de mock acadêmico: simplicidade e clareza acima de produção.
4. Tratar a identidade MultiCourts e o design system como compromissos, não sugestões.
5. Dados de demonstração são explícitos e substituíveis; nunca inventar evidências.
