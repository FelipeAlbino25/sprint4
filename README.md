<div align="center">

# MultiCourts

**Uma plataforma de gestão de quadras esportivas**

[![Node.js](https://img.shields.io/badge/Node.js-20%2B-339933?style=for-the-badge&logo=node.js&logoColor=white)](#)
[![TypeScript](https://img.shields.io/badge/TypeScript-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](#)
[![Express](https://img.shields.io/badge/Express-5-000000?style=for-the-badge&logo=express&logoColor=white)](#)
[![Prisma](https://img.shields.io/badge/Prisma-7-2D3748?style=for-the-badge&logo=prisma&logoColor=white)](#)
[![SQLite](https://img.shields.io/badge/SQLite-003B57?style=for-the-badge&logo=sqlite&logoColor=white)](#)
[![React](https://img.shields.io/badge/React-19-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)](#)
[![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white)](#)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white)](#)

</div>

---

## Sobre o Projeto

O **MultiCourts** é um mock funcional de uma aplicação para **gerenciamento de quadras esportivas**. Ele liga telas a uma API HTTP, aplica as regras de negócio dos requisitos e persiste os dados localmente, para que os fluxos possam ser demonstrados de ponta a ponta.

O projeto é um monorepo com um backend em **Express + Prisma + SQLite** e um frontend em **React + TypeScript + Vite + Tailwind CSS 3** (configurado via PostCSS, com utilitários no JSX e tokens de tema em `tailwind.config.js`). A documentação de requisitos e arquitetura fica em [`documentacao/GUIA-IMPLEMENTACAO-REQUISITOS.md`](documentacao/GUIA-IMPLEMENTACAO-REQUISITOS.md).


> Este é um **mock acadêmico**: não foi projetado para produção. Autenticação, autorização e integrações externas usam implementações simplificadas.

---

## Arquitetura

O backend segue uma separação em camadas, com o fluxo:

```text
HTTP → Routes → Controllers → Services → Repositories → Prisma/SQLite
                                  ↓
                    Interfaces de serviços externos (mocks)
```

- **Routes** — associam método/caminho HTTP a um controller.
- **Controllers** — traduzem HTTP (parâmetros, status, resposta). Sem regra de negócio.
- **Services** — validam regras do requisito e coordenam repositórios e integrações externas.
- **Repositories** — único ponto de acesso ao Prisma.
- **External** — interfaces e adaptadores mockados (ex.: geolocalização).

O frontend consome a API via `/api/...`; o Vite faz proxy para `http://localhost:3000` em desenvolvimento.

No frontend, a estilização usa **Tailwind CSS 3**: as classes utilitárias ficam diretamente nos componentes (`App.tsx`, `LoginPage.tsx`, `ProfilePortal.tsx`), enquanto `frontend/tailwind.config.js` consome os tokens do design system definidos como variáveis CSS em `frontend/src/index.css` (cores, tipografia Lexend/Plus Jakarta Sans, raios, sombras e breakpoints), conforme [`documentacao/DESIGN.md`](documentacao/DESIGN.md).

---

## Pré-requisitos

Antes de começar, certifique-se de ter instalado:

| Ferramenta | Versão | Motivo |
|---|---|---|
| **Node.js** | 20+ | Runtime do backend e do frontend |
| **npm** | — | Gerenciador de pacotes (workspaces na raiz) |

> **Observação:** não é necessário instalar nada globalmente para o banco — o projeto usa **SQLite** via `@prisma/adapter-better-sqlite3` e o Prisma é executado pelo próprio projeto.

---

## Para rodar localmente

### 1. Clone o repositório

```bash
git clone git@github.com:FelipeAlbino25/sprint4.git
cd sprint4
```

### 2. Instale as dependências

Na raiz do projeto (instala os workspaces `backend` e `frontend`):

```bash
npm install
```

### 3. Configure o banco de dados

Crie o arquivo `backend/.env` com a URL do SQLite:

```bash
# backend/.env
DATABASE_URL="file:./dev.db"
```

### 4. Aplique as migrações e gere o cliente Prisma

```bash
cd backend
npx prisma migrate dev
npx prisma generate
```

### 5. (Opcional) Popule os usuários de demonstração

```bash
npm run seed -w backend
```

### 6. Inicie API e frontend juntos

Na raiz do projeto:

```bash
npm run dev
```

- API: `http://localhost:3000`
- Frontend: `http://localhost:5173`

Seu app deverá estar rodando localmente — abra a URL exibida no terminal do frontend no navegador.

> O script `dev` do backend executa `prisma generate` automaticamente antes de iniciar, pois o cliente gerado é um artefato ignorado pelo Git.

### Usuários de demonstração (após o seed)

| Usuário | Senha | Perfil | Status |
|---|---|---|---|
| `proprietario` | `prop123` | Proprietário | Aprovado |
| `admin` | `admin123` | Administrador | — |
| `praticante` | `prat123` | Praticante | — |
| `proprietario_pendente` | `prop123` | Proprietário | Pendente |
| `proprietario_rejeitado` | `prop123` | Proprietário | Rejeitado |
| `inativo` | `inat123` | Praticante | Inativo |

---

## Limitações

Este projeto é um mock funcional e algumas capacidades são intencionalmente simplificadas:

- **Sem autenticação de produção:** senhas são comparadas em texto puro e a sessão fica no `localStorage`, sem token/expiração.
- **Autorização apenas no frontend:** o backend confia no `proprietarioId` enviado pelo cliente (padrão `1`), sem validar o usuário autenticado.
- **Geolocalização mockada:** retorna sempre as mesmas coordenadas para endereços válidos.
- **Fotos por URL:** não há upload nem armazenamento de arquivos binários.
- **Catálogo de esportes:** não há rota de cadastro de esportes; os itens devem ser semeados/inseridos no banco.
- **Sem testes automatizados:** os scripts de teste ainda são placeholders.

---

## Contribuindo

1. Crie uma branch de funcionalidade (`git checkout -b feature/nova-funcionalidade`)
2. Comite suas alterações (`git commit -m 'Adicionar nova funcionalidade'`)
3. Push para a branch (`git push origin feature/nova-funcionalidade`)
4. Abra um Pull Request
