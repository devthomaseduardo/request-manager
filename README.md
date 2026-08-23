# Request Manager

API para gerenciamento de solicitações, construída com foco em organização de código, regras de negócio, autenticação, controle de acesso e persistência de dados relacionais.

O projeto foi criado para representar uma aplicação backend próxima de um cenário real, evitando uma implementação limitada a operações CRUD. A proposta é permitir que usuários criem solicitações e acompanhem seu andamento, enquanto administradores gerenciam responsáveis, prioridades, status e histórico das alterações.

## Sobre o projeto

O Request Manager centraliza solicitações em um único fluxo de trabalho.

Cada solicitação possui um autor, prioridade, status, responsável opcional e histórico de movimentações. Dessa forma, a aplicação consegue representar não apenas o estado atual de uma solicitação, mas também sua evolução ao longo do tempo.

Exemplo de fluxo:

```text
Usuário cria uma solicitação
        ↓
OPEN
        ↓
Administrador atribui um responsável
        ↓
IN_PROGRESS
        ↓
Solicitação é atendida
        ↓
RESOLVED
        ↓
CLOSED
```

As alterações relevantes são registradas para permitir rastreabilidade das ações realizadas no sistema.

## Objetivos

O projeto tem como principais objetivos:

* construir uma API REST organizada e escalável;
* aplicar autenticação e autorização;
* trabalhar com relacionamentos utilizando PostgreSQL;
* utilizar Prisma para modelagem e acesso aos dados;
* separar responsabilidades entre rotas, serviços e infraestrutura;
* implementar validação dos dados recebidos pela API;
* centralizar tratamento de erros;
* registrar histórico de alterações das solicitações;
* criar regras de negócio além de operações CRUD;
* manter uma base preparada para integração com um frontend.

## Tecnologias

### Backend

* Node.js
* TypeScript
* Fastify
* Prisma ORM
* PostgreSQL
* Zod
* JWT

### Banco de dados

* PostgreSQL
* Prisma Migrate

### Desenvolvimento

* npm
* Git
* GitHub

## Estrutura do projeto

O repositório é dividido entre backend e frontend.

```text
request-manager/
├── backend/
│   ├── prisma/
│   │   ├── migrations/
│   │   └── schema.prisma
│   │
│   ├── src/
│   │   ├── config/
│   │   ├── generated/
│   │   │   └── prisma/
│   │   ├── lib/
│   │   ├── modules/
│   │   │   ├── auth/
│   │   │   ├── users/
│   │   │   └── requests/
│   │   ├── plugins/
│   │   ├── shared/
│   │   ├── app.ts
│   │   └── server.ts
│   │
│   ├── .env
│   ├── package.json
│   ├── prisma.config.ts
│   └── tsconfig.json
│
└── frontend/
```

A estrutura do backend segue uma separação por domínio. Em vez de concentrar toda a aplicação em pastas genéricas de controllers e services, cada módulo reúne as responsabilidades relacionadas àquela parte do sistema.

## Domínio

A aplicação possui três entidades centrais.

### User

Representa um usuário do sistema.

Principais informações:

```text
id
name
email
passwordHash
role
createdAt
updatedAt
```

A senha nunca é armazenada diretamente. Apenas seu hash deve ser persistido no banco.

Os usuários podem possuir os seguintes papéis:

```text
USER
ADMIN
```

### Request

Representa uma solicitação criada dentro da plataforma.

Principais informações:

```text
id
title
description
status
priority
createdById
assignedToId
createdAt
updatedAt
closedAt
```

Uma solicitação sempre possui um criador.

A atribuição de responsável é opcional, permitindo que uma nova solicitação seja criada antes de alguém assumir seu atendimento.

### RequestHistory

Registra alterações relevantes realizadas em uma solicitação.

Principais informações:

```text
id
requestId
actorId
fromStatus
toStatus
note
createdAt
```

Esse histórico permite responder perguntas como:

```text
Quem alterou a solicitação?
Qual era o status anterior?
Qual passou a ser o novo status?
Quando a alteração aconteceu?
```

## Relacionamentos

O modelo principal pode ser representado assim:

```text
User
 │
 │ cria
 ▼
Request
 │
 │ possui
 ▼
RequestHistory
 │
 │ alteração realizada por
 ▼
User
```

Uma solicitação também pode possuir outro usuário como responsável:

```text
Request
   │
   └──── assignedTo ────> User
```

Isso permite separar claramente quem abriu uma solicitação de quem está responsável por atendê-la.

## Status das solicitações

Os status definidos no domínio são:

```text
OPEN
IN_PROGRESS
RESOLVED
CLOSED
CANCELLED
```

### OPEN

Solicitação criada e aguardando tratamento.

### IN_PROGRESS

Solicitação em atendimento.

### RESOLVED

O problema ou solicitação foi resolvido, mas o fluxo ainda pode precisar de encerramento.

### CLOSED

Solicitação encerrada.

### CANCELLED

Solicitação cancelada antes da conclusão normal do fluxo.

## Prioridades

As solicitações podem ser classificadas em:

```text
LOW
MEDIUM
HIGH
URGENT
```

A prioridade padrão é:

```text
MEDIUM
```

A prioridade permite organizar o atendimento sem utilizar o status como indicador de urgência.

## Controle de acesso

O sistema trabalha inicialmente com dois níveis de permissão.

### USER

Um usuário comum pode:

* autenticar-se;
* criar solicitações;
* visualizar suas próprias solicitações;
* consultar detalhes de uma solicitação permitida;
* acompanhar o andamento;
* cancelar uma solicitação quando a regra de negócio permitir.

### ADMIN

Um administrador pode:

* visualizar todas as solicitações;
* alterar prioridades;
* atribuir responsáveis;
* alterar status;
* resolver solicitações;
* encerrar solicitações;
* consultar histórico;
* gerenciar operações administrativas.

As verificações de permissão devem acontecer no backend. O frontend não deve ser considerado uma camada de segurança.

## Regras de negócio

O Request Manager não trata mudanças de estado como simples atualizações de banco.

Exemplo:

```text
PATCH /requests/:id
```

não deve permitir que qualquer usuário envie:

```json
{
  "status": "CLOSED"
}
```

e altere livremente uma solicitação.

A mudança precisa passar pelas regras do domínio.

Exemplos de regras previstas:

* somente usuários autorizados podem alterar o status;
* um usuário comum não pode acessar solicitações de outros usuários;
* determinadas alterações são exclusivas de administradores;
* uma solicitação encerrada não deve aceitar qualquer alteração;
* mudanças de status devem gerar um registro no histórico;
* `closedAt` deve representar o momento real de encerramento;
* o responsável informado deve existir;
* e-mails de usuários devem ser únicos.

## Arquitetura

Uma rota HTTP não deve concentrar toda a lógica da aplicação.

O fluxo esperado é:

```text
HTTP Request
      ↓
Route
      ↓
Validation
      ↓
Service
      ↓
Prisma
      ↓
PostgreSQL
```

### Route

Responsável pela camada HTTP.

Exemplos:

* parâmetros;
* body;
* headers;
* status HTTP;
* resposta da API.

### Validation

Responsável por garantir que os dados recebidos possuem formato válido.

### Service

Responsável pelas regras de negócio.

Exemplos:

* verificar permissões;
* localizar solicitações;
* validar transições;
* definir datas;
* registrar histórico.

### Prisma

Responsável pela comunicação com o PostgreSQL.

Essa divisão reduz acoplamento e facilita testes e manutenção.

## Configuração do ambiente

Entre na pasta do backend:

```bash
cd backend
```

Instale as dependências:

```bash
npm install
```

Crie o arquivo `.env`.

Exemplo:

```env
NODE_ENV=development
PORT=3333
DATABASE_URL="postgresql://postgres:postgres@localhost:5432/request_manager"
JWT_SECRET="change-this-development-secret-with-32-chars"
```

Não utilize essas credenciais em produção.

Valores sensíveis devem ser configurados utilizando variáveis de ambiente.

Também existe um arquivo de referência em:

```text
backend/.env.example
```

Para criar ou promover um administrador no ambiente local, configure também:

```env
ADMIN_NAME="Admin"
ADMIN_EMAIL="admin@example.com"
ADMIN_PASSWORD="StrongPass123"
```

E execute:

```bash
npm run seed:admin
```

## Prisma

O Prisma utiliza o arquivo:

```text
prisma/schema.prisma
```

A configuração principal fica em:

```text
prisma.config.ts
```

Para validar o schema:

```bash
npx prisma validate
```

Para formatá-lo:

```bash
npx prisma format
```

Para verificar o estado das migrations:

```bash
npx prisma migrate status
```

Para gerar o Prisma Client:

```bash
npx prisma generate
```

Durante o desenvolvimento, uma nova migration pode ser criada com:

```bash
npx prisma migrate dev --name nome-da-migration
```

Antes de executar migrations destrutivas, é importante revisar o SQL gerado e verificar possíveis perdas de dados.

## Banco de dados

O projeto utiliza PostgreSQL.

O banco local esperado é:

```text
request_manager
```

A conexão é configurada pela variável:

```text
DATABASE_URL
```

O acesso ao banco pela aplicação deve ser centralizado para evitar múltiplas instâncias desnecessárias do Prisma Client.

Exemplo da responsabilidade esperada:

```text
src/lib/prisma.ts
```

## API

A API está organizada por recursos.

Documentação detalhada:

```text
docs/API.md
docs/POSTMAN.md
docs/DEPLOY_RENDER.md
docs/postman/request-manager.postman_collection.json
docs/postman/request-manager-local.postman_environment.json
```

Estrutura atual:

```text
├── /auth
├── /users
└── /requests
```

### Autenticação

Fluxos implementados:

```http
POST /auth/register
POST /auth/login
GET  /auth/me
```

`POST /auth/register` cria usuários com papel `USER`.

`POST /auth/login` retorna:

```json
{
  "token": "jwt-token",
  "user": {
    "id": "user-id",
    "name": "Thomas",
    "email": "thomas@example.com",
    "role": "USER"
  }
}
```

Use o token nas rotas protegidas:

```http
Authorization: Bearer jwt-token
```

### Usuários

Fluxos implementados:

```http
GET /users/me
GET /users
GET /users/:id
```

`GET /users` e `GET /users/:id` são rotas administrativas.

### Solicitações

Fluxos implementados:

```http
POST   /requests
GET    /requests
GET    /requests/:id
PATCH  /requests/:id
PATCH  /requests/:id/assign
PATCH  /requests/:id/status
GET    /requests/:id/history
```

Operações específicas do domínio possuem rotas próprias para evitar atualizações genéricas demais.

Filtros disponíveis em `GET /requests`:

```http
GET /requests?status=OPEN
GET /requests?priority=HIGH
GET /requests?mine=true
```

Usuários comuns enxergam apenas solicitações criadas por eles ou atribuídas a eles. Administradores enxergam todas.

## Exemplo de criação de solicitação

```http
POST /requests
```

```json
{
  "title": "Erro ao acessar relatório",
  "description": "O relatório financeiro não está carregando para meu usuário.",
  "priority": "HIGH"
}
```

Exemplo de resposta:

```json
{
  "request": {
    "id": "request-id",
    "title": "Erro ao acessar relatório",
    "description": "O relatório financeiro não está carregando para meu usuário.",
    "status": "OPEN",
    "priority": "HIGH",
    "createdAt": "2026-08-20T20:00:00.000Z",
    "createdBy": {
      "id": "user-id",
      "name": "Thomas",
      "email": "thomas@example.com",
      "role": "USER"
    },
    "assignedTo": null
  }
}
```

## Exemplo de alteração de status

```http
PATCH /requests/:id/status
```

```json
{
  "status": "IN_PROGRESS",
  "note": "Solicitação assumida pela equipe responsável."
}
```

Além de atualizar a solicitação, a operação deve registrar a movimentação no histórico.

## Respostas de erro

A API deve manter respostas consistentes.

Exemplo:

```json
{
  "error": "REQUEST_NOT_FOUND",
  "message": "Solicitação não encontrada."
}
```

Outro exemplo:

```json
{
  "error": "FORBIDDEN",
  "message": "Você não possui permissão para realizar esta operação."
}
```

O objetivo é evitar diferentes formatos de erro espalhados pela aplicação.

## Segurança

Alguns cuidados considerados na arquitetura:

* senhas armazenadas somente como hash;
* autenticação com token;
* autorização aplicada no backend;
* validação de dados recebidos;
* variáveis sensíveis fora do código;
* controle de acesso por função;
* mensagens de erro sem exposição de informações internas;
* prevenção de acesso a registros de outros usuários;
* validação de relacionamentos antes de persistir dados.

## Estado atual

O backend possui um MVP funcional.

Fluxos implementados:

* healthcheck com verificação do PostgreSQL;
* registro e login;
* autenticação com JWT;
* middleware de autorização por papel;
* listagem e consulta de usuários para admin;
* criação, listagem, detalhe e atualização permitida de solicitações;
* atribuição de responsável;
* mudança de status com histórico;
* tratamento global de erros;
* validação com Zod;
* build TypeScript para `dist`.

Entidades principais:

```text
User
Request
RequestHistory
```

Próximas melhorias:

* criar testes;
* adicionar Swagger/OpenAPI;
* adicionar Docker;
* criar CI com GitHub Actions.

## Roadmap

### Base

* [x] Separação entre backend e frontend
* [x] PostgreSQL
* [x] Prisma
* [x] Modelagem inicial
* [x] Usuários
* [x] Solicitações
* [x] Histórico de solicitações
* [x] Migration definitiva do domínio

### Backend

* [x] Configuração da aplicação Fastify
* [x] Prisma Client
* [x] Configuração de ambiente
* [x] Tratamento global de erros
* [x] Validação com Zod
* [x] Logs estruturados

### Autenticação

* [x] Registro
* [x] Login
* [x] Hash de senha
* [x] JWT
* [x] Middleware de autenticação
* [x] Controle de acesso por função

### Solicitações

* [x] Criar solicitação
* [x] Listar solicitações
* [x] Buscar solicitação
* [x] Atualizar dados permitidos
* [x] Atribuir responsável
* [x] Alterar prioridade
* [x] Alterar status
* [x] Cancelar solicitação
* [x] Encerrar solicitação

### Histórico

* [x] Registrar mudança de status
* [x] Registrar responsável pela alteração
* [x] Adicionar observações
* [x] Consultar histórico por solicitação

### Qualidade

* [ ] Testes unitários
* [ ] Testes de integração
* [ ] Testes das regras de autorização
* [ ] Documentação OpenAPI/Swagger
* [ ] Docker
* [ ] CI com GitHub Actions

### Frontend

* [ ] Autenticação
* [ ] Dashboard
* [ ] Listagem de solicitações
* [ ] Criação de solicitação
* [ ] Página de detalhes
* [ ] Histórico
* [ ] Área administrativa

## Decisões técnicas

### Por que PostgreSQL?

O domínio possui relacionamentos claros entre usuários, solicitações, responsáveis e histórico.

Um banco relacional fornece uma estrutura adequada para garantir integridade entre essas entidades.

### Por que Prisma?

O Prisma fornece:

* modelagem tipada;
* migrations;
* integração com TypeScript;
* consultas estruturadas;
* relacionamentos;
* geração automática de client.

### Por que armazenar histórico?

Guardar apenas:

```text
status = CLOSED
```

mostra somente o estado atual.

Com histórico, a aplicação consegue representar o processo:

```text
OPEN
↓
IN_PROGRESS
↓
RESOLVED
↓
CLOSED
```

junto com o usuário responsável por cada alteração.

Isso aproxima a aplicação de sistemas utilizados em operações reais.

### Por que separar `createdBy` e `assignedTo`?

Porque são responsabilidades diferentes.

Quem solicita não precisa ser quem atende.

```text
createdBy
```

representa o autor.

```text
assignedTo
```

representa o responsável pelo atendimento.

## Princípios utilizados

O desenvolvimento do projeto busca manter alguns princípios:

```text
Rotas pequenas
Regras de negócio explícitas
Validação antes da persistência
Erros consistentes
Responsabilidades separadas
Banco modelado pelo domínio
Código tipado
Permissões no backend
Histórico para operações importantes
```

## Motivação

O Request Manager também funciona como projeto de estudo e demonstração de engenharia backend.

O foco não está apenas em provar que é possível cadastrar, editar e remover registros. O objetivo é demonstrar decisões comuns em aplicações profissionais:

* autenticação;
* autorização;
* modelagem relacional;
* migrations;
* transações;
* regras de negócio;
* separação de responsabilidades;
* validação;
* tratamento de erros;
* rastreabilidade;
* testes;
* documentação;
* integração entre frontend e backend.

## Autor

Thomas Eduardo

Desenvolvedor Full Stack

Tecnologias utilizadas no desenvolvimento incluem TypeScript, Node.js, PostgreSQL, Prisma e ferramentas do ecossistema web moderno.

## Licença

Este projeto foi desenvolvido para fins de estudo, evolução técnica e portfólio.

A definição de uma licença pública específica pode ser adicionada posteriormente conforme a forma de distribuição do projeto.
