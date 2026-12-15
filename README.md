# Request Manager

> **Nome proposto: Chamado.** É a palavra que qualquer equipe usa para "pedido que alguém abriu e alguém precisa resolver". O repositório continua como `request-manager` até a troca ser aprovada.

API REST para abrir e acompanhar solicitações dentro de uma equipe. Quem abre a solicitação acompanha o andamento. O administrador define responsável, prioridade e situação, e cada mudança de situação fica registrada no histórico com quem mudou, de qual para qual e uma observação.

Foi feito como projeto de portfólio de backend, com foco em regras de negócio, autenticação, controle de acesso por papel e banco relacional, indo além de um CRUD simples.

## O que ele faz

- **Contas.** Cadastro, login com JWT (válido por 7 dias) e consulta do próprio perfil. Senhas guardadas só como hash bcrypt.
- **Papéis.** `USER` e `ADMIN`. Um script cria ou promove o primeiro administrador.
- **Solicitações.** Título, descrição, prioridade (`LOW`, `MEDIUM`, `HIGH`, `URGENT`), situação (`OPEN`, `IN_PROGRESS`, `RESOLVED`, `CLOSED`, `CANCELLED`), autor e responsável opcional.
- **Quem vê o quê.** O usuário comum só vê o que criou ou o que está com ele. O administrador vê tudo e pode filtrar por situação, prioridade e "só as minhas".
- **Edição.** O autor ou o administrador podem mudar título, descrição e prioridade. Solicitações `CLOSED` ou `CANCELLED` ficam travadas.
- **Situação e histórico.** Só o administrador muda a situação. Cada mudança grava uma linha em `RequestHistory` na mesma transação, e `closedAt` é preenchido ao fechar ou cancelar.
- **Erros padronizados.** Erros de negócio (`AppError`) e de validação (Zod) saem no mesmo formato.
- **Documentação.** Swagger em `/docs` e coleção do Postman em `docs/postman/`.

## Como funciona

```
HTTP ─► Fastify ─► rota do módulo ─► Zod valida ─► Service aplica a regra ─► Prisma ─► PostgreSQL
                     │
                     └─ authenticate (JWT) e authorize(['ADMIN']) como preHandler
```

O código fica em `backend/src`, organizado por domínio:

```
modules/auth/       cadastro, login e /auth/me
modules/users/      perfil e consulta de usuários (admin)
modules/requests/   solicitações, situação, responsável e histórico
middlewares/        authenticate e authorize
shared/errors/      AppError e handler global
plugins/swagger.ts  documentação OpenAPI
scripts/seed-admin.ts
```

Modelo de dados (`backend/prisma/schema.prisma`):

| Tabela | Campos principais |
| :--- | :--- |
| `User` | nome, e-mail único, hash da senha, papel |
| `Request` | título, descrição, situação, prioridade, autor, responsável, `closedAt` |
| `RequestHistory` | solicitação, quem agiu, situação anterior, situação nova, observação |

## Rotas

| Método | Caminho | Quem pode |
| :--- | :--- | :--- |
| `GET` | `/health` | todos (confere o banco) |
| `POST` | `/auth/register` | todos |
| `POST` | `/auth/login` | todos |
| `GET` | `/auth/me` e `/users/me` | logado |
| `GET` | `/users` e `/users/:id` | admin |
| `GET` | `/requests` | logado (filtros `status`, `priority`, `mine`) |
| `POST` | `/requests` | logado |
| `GET` | `/requests/:id` | autor, responsável ou admin |
| `PATCH` | `/requests/:id` | autor ou admin |
| `PATCH` | `/requests/:id/assign` | admin |
| `PATCH` | `/requests/:id/status` | admin |
| `GET` | `/requests/:id/history` | autor, responsável ou admin |

Exemplos completos de pedido e resposta: [docs/API.md](docs/API.md). Postman: [docs/POSTMAN.md](docs/POSTMAN.md).

## Rodar

Precisa de Node 22 e PostgreSQL (ou Docker).

```bash
docker compose up -d db       # só o PostgreSQL (o serviço api sobe a API em contêiner)
cd backend
cp .env.example .env          # DATABASE_URL, JWT_SECRET (32+ caracteres), PORT
npm install
npx prisma migrate deploy
npm run dev                   # http://localhost:3333/docs
```

Para criar o primeiro administrador, preencha `ADMIN_NAME`, `ADMIN_EMAIL` e `ADMIN_PASSWORD` no `.env` e rode `npm run seed:admin`.

Outros comandos: `npm run check` (tipos), `npm run build`, `npm test` (Vitest). O CI do GitHub aplica as migrações num PostgreSQL, confere tipos, compila e roda os testes. Publicação no Render: [docs/DEPLOY_RENDER.md](docs/DEPLOY_RENDER.md) e `render.yaml`.

Tecnologias: Node 22, TypeScript, Fastify 5, Prisma 7 com `@prisma/adapter-pg`, PostgreSQL, Zod 4, `@fastify/jwt`, bcrypt, Vitest e Docker.

## O que ele não faz

- **Não segue um fluxo de situação.** O administrador pode ir de qualquer situação para qualquer outra, inclusive reabrir `CLOSED` como `OPEN` ou fechar sem passar por `RESOLVED`.
- **Não registra troca de responsável no histórico.** Só mudanças de situação entram em `RequestHistory`.
- **Não impede o usuário comum de escolher responsável ao criar.** A rota de atribuir é só de admin, mas `POST /requests` aceita `assignedToId` de qualquer pessoa logada.
- **Não pagina listas.** `GET /requests` devolve tudo de uma vez.
- **Não tem limite de tentativas no login** nem forma de invalidar um token antes de 7 dias.
- **Não tem comentários, anexos nem notificações** nas solicitações.
- **Tem poucos testes.** São 4 testes (validação do cadastro e healthcheck). As regras de negócio não têm teste.
- **Não tem frontend.** A pasta `frontend/` citada no README antigo não existe.

## Planos atuais

Cada item tem uma issue aberta.

- Fluxo de situação com transições permitidas.
- Só o administrador escolhe responsável, também na criação, e a troca entra no histórico.
- Testes das regras de negócio e das permissões.
- Paginação e busca em `GET /requests`.
- Limite de tentativas no login.
- Limpar o repositório: cliente Prisma gerado, arquivos `.vscode/.advpl`, `package.json` duplicado na raiz e as três cópias das skills de IA.

## Planos futuros

- Comentários e anexos nas solicitações.
- Notificação por e-mail quando a situação ou o responsável mudar.
- Prazo de atendimento por prioridade (SLA) e aviso de atraso.
- Frontend em React para usuários e administradores.
- Token de renovação e saída que invalida o token.
