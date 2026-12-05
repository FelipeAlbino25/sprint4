# Guia de implementação de requisitos e arquitetura

Este documento registra o fluxo de desenvolvimento definido no projeto para transformar requisitos e diagramas em persistência, API e telas. Use este roteiro a cada novo requisito funcional e atualize esta documentação quando uma decisão arquitetural mudar.

## 1. Visão geral do projeto e escopo

Este repositório entrega um **mock funcional da aplicação** para demonstrar os requisitos funcionais que o grupo modela. O objetivo é ligar telas a uma API, aplicar regras dos requisitos e persistir dados localmente para que os fluxos possam ser demonstrados. Não é necessário construir todas as capacidades de um produto de produção.

**Não implemente autenticação ou autorização por padrão.** Só inclua login, cadastro de usuários, sessões, tokens e controles de acesso se isso aparecer explicitamente nos requisitos/diagramas do requisito recebido. A existência de um ator como “proprietário” ou de um identificador de proprietário não significa que seja necessário criar autenticação: no mock atual o `proprietarioId` padrão `1` identifica os dados de demonstração.

### Stack e estrutura

- Repositório npm com workspaces; o comando de desenvolvimento na raiz inicia API e frontend juntos.
- **Backend:** Node.js, TypeScript, Express 5, Prisma 7, SQLite via `@prisma/adapter-better-sqlite3`, `tsx` para desenvolvimento, Pino para logs.
- **Frontend:** React 19, TypeScript, Vite 8 e Tailwind CSS 3 (via PostCSS), com utilitários no JSX e `tailwind.config.js` para tokens de tema (fontes, cores e breakpoints).
- **Banco:** SQLite local (`backend/.env`, `DATABASE_URL="file:./dev.db"`). O arquivo do banco é local e ignorado pelo Git.
- **Integração em desenvolvimento:** Vite encaminha `/api` para `http://localhost:3000`; frontend usa URLs relativas `/api/...`.
- Dependências ficam no `package-lock.json` da raiz. Execute `npm install` na raiz após clonar.

```text
backend/
  prisma/schema.prisma       # modelos, relações e datasource
  prisma/migrations/         # migrações versionadas
  src/server.ts              # Express, middleware, montagem dos routers e erros
  src/controllers/           # adaptadores HTTP
  src/services/              # casos de uso e regras de negócio
  src/repositories/          # acesso a dados via Prisma
  src/external/              # interfaces e adaptadores de integrações externas
  src/lib/prisma.ts          # cliente Prisma e adapter SQLite
frontend/
  src/App.tsx                # tela atual do mock de gerenciamento
  src/index.css              # diretivas Tailwind + base (fontes e reset)
  tailwind.config.js         # tokens de tema e breakpoints
  postcss.config.js          # Tailwind + autoprefixer
  vite.config.ts             # proxy local da API
```

### Executar localmente

1. Instale dependências na raiz: `npm install`.
2. Garanta `backend/.env` com `DATABASE_URL="file:./dev.db"`. Não compartilhe nem comite `.env`.
3. No backend, aplique as migrações existentes: `cd backend && npx prisma migrate dev`.
4. Na raiz, rode `npm run dev`; Vite fica em `http://localhost:5173` e API em `http://localhost:3000`.
5. Para gerar build de ambos: `npm run build --workspaces`.

O script `dev` do backend executa `prisma generate` antes de iniciar, pois `backend/src/generated/prisma` é artefato ignorado e pode não existir após clone. Após alterar `schema.prisma`, crie uma migração nomeada; consulte o passo 2 deste roteiro.

## 2. Decisões de arquitetura

O backend usa **Node.js, TypeScript, Express e Prisma 7**, com banco **SQLite** no ambiente atual. A aplicação segue MVC com uma separação adicional de serviços e repositórios:

```text
HTTP → Routes → Controllers → Services → Repositories → Prisma/SQLite
                                ↓
                     Interfaces de serviços externos
```

- **Routes** associam método e caminho HTTP a um controller.
- **Controllers** leem parâmetros/body, chamam serviços e definem status e resposta HTTP. Não contêm regras de negócio nem consultas Prisma.
- **Services** implementam validações e regras do requisito, coordenam repositórios e serviços externos e registram eventos de auditoria quando necessário.
- **Repositories** concentram acesso ao banco via Prisma. Controllers e telas não acessam Prisma diretamente.
- **Serviços externos** são definidos por interfaces e injetados no serviço de domínio. Durante o desenvolvimento usam adaptadores mockados, determinísticos e substituíveis.
- **Frontend** chama a API HTTP; não importa código do backend nem acessa o banco. Vite encaminha `/api` para `http://localhost:3000`.

O schema atual usa nomes de modelos em português e strings nos campos de estado/tipo (por exemplo `status`, `modoConfirmacao`), com `Json` para dados estruturados que ainda não precisam de tabelas próprias. Relações entre entidades devem ser modeladas explicitamente e com chaves estrangeiras. Mantenha esta abordagem consistente, salvo decisão justificada por um novo requisito.

## 3. Fluxo de trabalho para cada requisito novo

### Passo 1 — Enviar a documentação do requisito funcional

A pessoa responsável fornece à IA os artefatos do requisito: descrição, critérios de aceite, regras de negócio e exceções. Inclua diagramas de caso de uso, classes, sequência e/ou atividade quando existirem. Informe também qual ator pode executar cada operação.

A IA deve primeiro resumir o fluxo e extrair:

- entidades, atributos, relações, cardinalidades e restrições;
- operações disponíveis e ator responsável;
- validações e regras de negócio;
- respostas de sucesso e erros, incluindo caminhos alternativos;
- dependências externas e eventos de auditoria;
- telas e ações necessárias para cobrir as operações.

Se os diagramas divergirem do texto, sinalize a divergência antes de escolher uma interpretação. Não invente regras que os artefatos não definem; registre as suposições.

### Passo 2 — Atualizar o Prisma a partir do modelo

Antes de criar controllers ou telas, compare o modelo conceitual com `backend/prisma/schema.prisma` e atualize o schema para representar os dados e relações persistentes do requisito.

- Reuse modelos e relações existentes quando representarem o mesmo conceito.
- Prefira relações normalizadas para entidades consultadas ou compartilhadas. Use `Json` para configurações ou estruturas aninhadas sem ciclo de vida próprio.
- Inclua chaves estrangeiras, índices, unicidade, nulabilidade e ações de exclusão coerentes com os diagramas.
- Para SQLite, mantenha estados/enumerações como `String` se o Prisma/provider não aceitar o tipo desejado.
- Não edite `backend/src/generated/prisma` manualmente: esse diretório é gerado e ignorado pelo Git.

Depois de alterar o schema, no diretório `backend`, crie e aplique uma migração nomeada e gere o cliente:

```bash
npx prisma migrate dev --name nome_curto_do_requisito
npx prisma generate
```

Revise o SQL gerado antes de prosseguir. Não apague, recrie ou resete o banco de desenvolvimento para contornar uma migração.

### Passo 3 — Mapear operações para a API

Para cada ação dos diagramas, escreva uma tabela de contrato antes de implementar:

| Ação do requisito | Método e caminho | Entrada | Resposta/erro |
| --- | --- | --- | --- |
| Exemplo: listar itens do ator | `GET /api/recurso?proprietarioId=1` | query | `200` com lista |

Use caminhos sob `/api` e verbos HTTP coerentes: `GET` consulta, `POST` cria, `PUT` atualiza o recurso, `PATCH` aplica uma mudança de estado específica, `DELETE` exclui. Não crie endpoints que não correspondam a uma operação necessária. Liste relações e catálogos auxiliares usados pelos formulários.

### Passo 4 — Implementar o backend em camadas

Crie ou estenda arquivos seguindo esta organização:

```text
backend/src/
  controllers/<recurso>.controller.ts
  services/<recurso>.service.ts
  repositories/<recurso>.repository.ts
  repositories/<dependencia>.repository.ts   # quando necessário
  external/<integracao>.ts                    # interface e adaptador mockado
  routes/<recurso>.routes.ts
```

Ordem de implementação recomendada:

1. **Repository:** consultas e gravações Prisma tipadas, sem regras de negócio.
2. **External adapter:** interface e implementação mockada; defina também comportamento de falha quando o diagrama prevê falhas.
3. **Service:** validação, regras, coordenação, controle de propriedade e auditoria.
4. **Controller:** conversão HTTP, parâmetros, chamada ao serviço, códigos de resposta.
5. **Routes:** registrar cada operação no router e montar o router em `backend/src/server.ts`.

Regras para todas as camadas:

- Não colocar lógica de domínio em controller, repository ou frontend.
- Não chamar Prisma diretamente fora dos repositories.
- Manter a injeção do adaptador externo para permitir substituição do mock.
- Retornar erros de domínio com status HTTP apropriado; o middleware em `server.ts` converte-os em JSON `{ "error": "..." }`.
- Registrar em `RegistroOperacao` as ações que o requisito ou diagrama manda auditar.
- Se houver exclusão condicionada por dependências (por exemplo, reservas futuras), verificar isso no service e seguir o fluxo alternativo modelado, como oferecer inativação.

### Passo 5 — Criar a tela administrativa

A interface existente é administrativa, com navegação lateral, resumo, busca/filtros, tabela de registros e formulários em modal. O estilo usa cores neutras, componentes responsivos e estados claros de carregamento, vazio, sucesso e erro.

Para cada operação exposta no backend, inclua uma ação de tela correspondente quando fizer parte do fluxo do ator. Inclua formulários para dados obrigatórios e relações, feedback dos erros enviados pela API e confirmação para ações destrutivas. Catálogos sem rota de cadastro devem ter seus itens previamente semeados/inseridos; não simule uma rota inexistente no frontend.

Use `fetch` para `/api/...`; o proxy está em `frontend/vite.config.ts`. Mantenha os tipos de request/response próximos ao módulo da tela ou em arquivo de tipos compartilhado do frontend.

### Passo 6 — Validar e relatar

Execute as verificações adequadas ao escopo solicitado. Para mudanças de schema/API/UI, no mínimo:

```bash
npm run build --workspaces
```

Quando fizer sentido, inicie os servidores e faça chamadas HTTP de ponta a ponta, cobrindo sucesso, validação, não encontrado e caminhos alternativos de negócio. Registre explicitamente quais chamadas foram verificadas; uma compilação bem-sucedida não prova que a rota funciona em runtime.

Ao concluir, informe arquivos criados/alterados, migrações aplicadas, rotas adicionadas, comportamento do mock e comandos/verificações executados. Aponte limitações ou suposições em aberto.

## 4. Implementação de referência: gerenciamento de quadras

Esta implementação é o exemplo atual de aplicação do fluxo. Use como referência de separação de camadas, não como requisito para outros domínios.

### Schema e dados

Em `backend/prisma/schema.prisma`:

- `Quadra`: proprietário, nome, endereço, latitude/longitude, preço por hora, regras de uso, funcionamento, política de cancelamento, modo de confirmação e status.
- `Esporte`: catálogo de esportes.
- `QuadraEsporte`: relação muitos-para-muitos entre quadras e esportes.
- `Foto`: metadados e URL das fotos de uma quadra.
- `Reserva`: datas, status e relação com a quadra; usada para impedir exclusão com reservas futuras.
- `RegistroOperacao`: auditoria.

A migração inicial está em `backend/prisma/migrations/20261205025724_init/`. Os campos de funcionamento e política de cancelamento são `Json`; modos e status são `String`.

### Camadas e rotas atuais

- Rotas: `backend/src/routes/quadra.routes.ts`
- Controller: `backend/src/controllers/quadra.controller.ts`
- Regras: `backend/src/services/quadra.service.ts`
- Persistência: `backend/src/repositories/quadra.repository.ts`, `reserva.repository.ts` e `auditoria.repository.ts`
- Geolocalização mockada: `backend/src/external/geolocalizacao.ts`
- Montagem da API: `backend/src/server.ts`

Contrato atual:

| Método | Caminho | Função |
| --- | --- | --- |
| `GET` | `/api/quadras` | Lista quadras do proprietário (query `proprietarioId`, atualmente padrão `1`) |
| `GET` | `/api/quadras/esportes` | Lista esportes disponíveis para o formulário |
| `POST` | `/api/quadras` | Cadastra quadra, com `proprietarioId`, dados, `esporteIds` e fotos opcionais |
| `PUT` | `/api/quadras/:id` | Atualiza dados, relações de esporte e fotos |
| `PATCH` | `/api/quadras/:id/inativar` | Altera status para `INATIVA` e audita a ação |
| `DELETE` | `/api/quadras/:id` | Exclui se não houver reservas futuras; caso contrário responde `409` sugerindo inativação |

A geolocalização usa `GeolocalizacaoMock`, que retorna coordenadas fixas para endereços não vazios. A interface de serviço permite substituir esse adaptador por uma integração real sem acoplar o domínio ao provedor.

### Interface atual

`frontend/src/App.tsx` implementa lista, busca, filtro por status, cadastro, edição, leitura do catálogo de esportes, inativação e exclusão. Ao receber o conflito de exclusão por reservas futuras, pergunta se o usuário deseja inativar a quadra. O catálogo de esportes tem rota de leitura, mas não tem rota de cadastro.

### Limitações atuais que não devem ser confundidas com decisões finais

- Não há autenticação/autorização porque elas não fazem parte do escopo deste mock. O `proprietarioId` tem padrão `1` para identificar dados de demonstração. Só adicione autenticação se outro requisito a pedir explicitamente.
- Não existe endpoint para criar/editar esportes. Cadastre dados de catálogo por seed/migração ou implemente requisito e rotas próprias antes de esperar opções no formulário.
- O adaptador de geolocalização devolve sempre as mesmas coordenadas para endereços válidos; elas são apenas mock e não representam o endereço informado.
- Fotos são enviadas como URL e metadados; não há upload ou armazenamento de arquivos binários.
- Não há fluxo de reativação de quadra definido nos diagramas implementados.

## 5. Instrução para a IA que receber um novo requisito

Ao receber novos diagramas ou requisito, siga esta sequência sem pular etapas:

1. Leia os artefatos e resuma entidades, operações, regras, atores e exceções. Trate este repositório como mock funcional; não acrescente autenticação, autorização ou infraestrutura de produção sem requisito explícito.
2. Compare com este guia e com o código atual; identifique reuso, conflitos e suposições.
3. Apresente a tabela de operações/rotas e os modelos/relacionamentos propostos.
4. Atualize o Prisma e aplique a migração antes de codificar a API.
5. Implemente repositories, interfaces/adaptadores externos mockados, services, controllers e routes nessa ordem.
6. Monte as rotas em `server.ts` e cubra cada operação com uma tela coerente no frontend.
7. Compile e, quando possível, valide a API em execução, inclusive fluxos de erro e alternativas.
8. Atualize este guia se adicionar uma convenção arquitetural nova; não copie os detalhes do domínio de quadras para requisitos sem relação.
9. Finalize com resumo, arquivos, migração, endpoints, verificações executadas e pontos ainda ausentes.

Se um artefato estiver incompleto, avance com o que estiver definido, marque as suposições no resultado e peça esclarecimento apenas para decisões que bloqueiem uma implementação correta.
