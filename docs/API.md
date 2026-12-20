# Documentacao da API - Request Manager

API REST para gerenciamento de solicitacoes internas com autenticação, controle de acesso, histórico e persistência em PostgreSQL.

## Base URL

Ambiente local:

```text
http://localhost:3333
```

## Autenticacao

As rotas protegidas exigem JWT no header:

```http
Authorization: Bearer <token>
```

O token é retornado em `POST /auth/login`.

## Papeis

```text
USER
ADMIN
```

`USER` pode criar e consultar solicitacoes permitidas.

`ADMIN` pode consultar usuários, listar todas as solicitacoes, atribuir responsável e alterar status.

## Healthcheck

### GET /health

Verifica se a API está online e se o PostgreSQL está respondendo.

Resposta `200`:

```json
{
  "status": "ok",
  "database": "connected",
  "timestamp": "2026-08-23T20:00:00.000Z"
}
```

## Auth

### POST /auth/register

Cria um usuário comum.

Body:

```json
{
  "name": "Thomas Eduardo",
  "email": "thomas@example.com",
  "password": "StrongPass123"
}
```

Resposta `201`:

```json
{
  "user": {
    "id": "uuid",
    "name": "Thomas Eduardo",
    "email": "thomas@example.com",
    "role": "USER",
    "createdAt": "2026-08-23T20:00:00.000Z",
    "updatedAt": "2026-08-23T20:00:00.000Z"
  }
}
```

Erros comuns:

```json
{
  "error": "EMAIL_ALREADY_EXISTS",
  "message": "A user with this email already exists."
}
```

### POST /auth/login

Autentica um usuário e retorna o JWT.

Body:

```json
{
  "email": "thomas@example.com",
  "password": "StrongPass123"
}
```

Resposta `200`:

```json
{
  "token": "jwt-token",
  "user": {
    "id": "uuid",
    "name": "Thomas Eduardo",
    "email": "thomas@example.com",
    "role": "USER",
    "createdAt": "2026-08-23T20:00:00.000Z",
    "updatedAt": "2026-08-23T20:00:00.000Z"
  }
}
```

### GET /auth/me

Retorna o usuário autenticado.

Headers:

```http
Authorization: Bearer <token>
```

Resposta `200`:

```json
{
  "user": {
    "id": "uuid",
    "name": "Thomas Eduardo",
    "email": "thomas@example.com",
    "role": "USER",
    "createdAt": "2026-08-23T20:00:00.000Z",
    "updatedAt": "2026-08-23T20:00:00.000Z"
  }
}
```

## Users

Todas as rotas de usuários exigem autenticação.

### GET /users/me

Retorna o usuário autenticado.

Resposta `200`:

```json
{
  "user": {
    "id": "uuid",
    "name": "Thomas Eduardo",
    "email": "thomas@example.com",
    "role": "USER",
    "createdAt": "2026-08-23T20:00:00.000Z",
    "updatedAt": "2026-08-23T20:00:00.000Z"
  }
}
```

### GET /users

Rota administrativa.

Resposta `200`:

```json
{
  "users": [
    {
      "id": "uuid",
      "name": "Thomas Eduardo",
      "email": "thomas@example.com",
      "role": "USER",
      "createdAt": "2026-08-23T20:00:00.000Z",
      "updatedAt": "2026-08-23T20:00:00.000Z"
    }
  ]
}
```

### GET /users/:id

Rota administrativa.

Resposta `200`:

```json
{
  "user": {
    "id": "uuid",
    "name": "Thomas Eduardo",
    "email": "thomas@example.com",
    "role": "USER",
    "createdAt": "2026-08-23T20:00:00.000Z",
    "updatedAt": "2026-08-23T20:00:00.000Z"
  }
}
```

## Requests

Todas as rotas de solicitacoes exigem autenticação.

Status permitidos:

```text
OPEN
IN_PROGRESS
RESOLVED
CLOSED
CANCELLED
```

Prioridades permitidas:

```text
LOW
MEDIUM
HIGH
URGENT
```

### POST /requests

Cria uma solicitação.

Só o administrador pode mandar `assignedToId` para já criar com responsável. Se um usuário comum mandar esse campo, a resposta é `403` com `FORBIDDEN` e nada é criado.

Body:

```json
{
  "title": "Erro ao acessar relatório",
  "description": "O relatório financeiro não está carregando para meu usuário.",
  "priority": "HIGH"
}
```

Resposta `201`:

```json
{
  "request": {
    "id": "uuid",
    "title": "Erro ao acessar relatório",
    "description": "O relatório financeiro não está carregando para meu usuário.",
    "status": "OPEN",
    "priority": "HIGH",
    "createdById": "uuid",
    "assignedToId": null,
    "closedAt": null,
    "createdBy": {
      "id": "uuid",
      "name": "Thomas Eduardo",
      "email": "thomas@example.com",
      "role": "USER"
    },
    "assignedTo": null,
    "history": [
      {
        "id": "uuid",
        "fromStatus": null,
        "toStatus": "OPEN",
        "note": "Request created."
      }
    ]
  }
}
```

### GET /requests

Lista solicitações.

Query params opcionais:

```text
status=OPEN
priority=HIGH
mine=true
```

Exemplos:

```http
GET /requests
GET /requests?status=OPEN
GET /requests?priority=HIGH&mine=true
```

Resposta `200`:

```json
{
  "requests": [
    {
      "id": "uuid",
      "title": "Erro ao acessar relatório",
      "status": "OPEN",
      "priority": "HIGH",
      "createdBy": {
        "id": "uuid",
        "name": "Thomas Eduardo",
        "email": "thomas@example.com",
        "role": "USER"
      },
      "assignedTo": null
    }
  ]
}
```

### GET /requests/:id

Busca uma solicitação por ID.

Resposta `200`:

```json
{
  "request": {
    "id": "uuid",
    "title": "Erro ao acessar relatório",
    "description": "O relatório financeiro não está carregando para meu usuário.",
    "status": "OPEN",
    "priority": "HIGH",
    "history": []
  }
}
```

### PATCH /requests/:id

Atualiza campos permitidos de uma solicitação.

Body:

```json
{
  "title": "Erro ao acessar relatório financeiro",
  "description": "O relatório financeiro não está carregando para meu usuário desde ontem.",
  "priority": "URGENT"
}
```

Resposta `200`:

```json
{
  "request": {
    "id": "uuid",
    "title": "Erro ao acessar relatório financeiro",
    "priority": "URGENT"
  }
}
```

### PATCH /requests/:id/assign

Rota administrativa.

Atribui ou remove responsável.

Body para atribuir:

```json
{
  "assignedToId": "uuid"
}
```

Body para remover:

```json
{
  "assignedToId": null
}
```

Resposta `200`:

```json
{
  "request": {
    "id": "uuid",
    "assignedToId": "uuid",
    "assignedTo": {
      "id": "uuid",
      "name": "Admin",
      "email": "admin@example.com",
      "role": "ADMIN"
    }
  }
}
```

### PATCH /requests/:id/status

Rota administrativa.

Altera o status e registra histórico.

Body:

```json
{
  "status": "IN_PROGRESS",
  "note": "Atendimento iniciado pela equipe."
}
```

Resposta `200`:

```json
{
  "request": {
    "id": "uuid",
    "status": "IN_PROGRESS",
    "closedAt": null,
    "history": [
      {
        "fromStatus": null,
        "toStatus": "OPEN",
        "note": "Request created."
      },
      {
        "fromStatus": "OPEN",
        "toStatus": "IN_PROGRESS",
        "note": "Atendimento iniciado pela equipe."
      }
    ]
  }
}
```

Quando o status for `CLOSED` ou `CANCELLED`, `closedAt` recebe a data de encerramento.

Transições permitidas:

| De | Pode ir para |
| :--- | :--- |
| `OPEN` | `IN_PROGRESS`, `CANCELLED` |
| `IN_PROGRESS` | `RESOLVED`, `OPEN`, `CANCELLED` |
| `RESOLVED` | `CLOSED`, `IN_PROGRESS` |
| `CLOSED` | nenhuma |
| `CANCELLED` | nenhuma |

Mudar para a mesma situação responde `409` com `REQUEST_STATUS_UNCHANGED`. Qualquer transição fora da tabela responde `409`:

```json
{
  "error": "INVALID_STATUS_TRANSITION",
  "message": "Request cannot move from OPEN to CLOSED.",
  "details": {
    "from": "OPEN",
    "to": "CLOSED",
    "allowed": ["IN_PROGRESS", "CANCELLED"]
  }
}
```

### GET /requests/:id/history

Lista o histórico da solicitação.

Resposta `200`:

```json
{
  "history": [
    {
      "id": "uuid",
      "requestId": "uuid",
      "actorId": "uuid",
      "fromStatus": "OPEN",
      "toStatus": "IN_PROGRESS",
      "note": "Atendimento iniciado pela equipe.",
      "createdAt": "2026-08-23T20:00:00.000Z",
      "actor": {
        "id": "uuid",
        "name": "Admin",
        "email": "admin@example.com",
        "role": "ADMIN"
      }
    }
  ]
}
```

## Formato de erro

### Validação

```json
{
  "error": "VALIDATION_ERROR",
  "message": "Invalid request data.",
  "details": []
}
```

### Sem autenticação

```json
{
  "error": "UNAUTHORIZED",
  "message": "Authentication required."
}
```

### Sem permissão

```json
{
  "error": "FORBIDDEN",
  "message": "You do not have permission to access this resource."
}
```

### Não encontrado

```json
{
  "error": "REQUEST_NOT_FOUND",
  "message": "Request was not found."
}
```

## Fluxo recomendado para teste

1. `GET /health`
2. `POST /auth/register`
3. `POST /auth/login`
4. `GET /auth/me`
5. `POST /requests`
6. `GET /requests`
7. Criar admin com `npm run seed:admin`
8. `POST /auth/login` com admin
9. `PATCH /requests/:id/status`
10. `GET /requests/:id/history`
