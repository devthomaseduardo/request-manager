# Postman - Request Manager

Este guia explica como importar e usar a coleção Postman da API.

## Arquivos

```text
docs/postman/request-manager.postman_collection.json
docs/postman/request-manager-local.postman_environment.json
```

## 1. Subir a API local

Entre no backend:

```bash
cd backend
```

Instale as dependências:

```bash
npm install
```

Crie o `.env`:

```bash
cp .env.example .env
```

Configure `DATABASE_URL` e `JWT_SECRET`.

Rode as migrations:

```bash
npm run prisma:migrate
```

Crie um admin local para testar rotas administrativas:

```bash
npm run seed:admin
```

Suba a API:

```bash
npm run dev
```

A API deve ficar em:

```text
http://localhost:3333
```

## 2. Importar no Postman

1. Abra o Postman.
2. Clique em `Import`.
3. Selecione os arquivos:
   - `docs/postman/request-manager.postman_collection.json`
   - `docs/postman/request-manager-local.postman_environment.json`
4. Clique em `Import`.

## 3. Selecionar ambiente

No canto superior direito do Postman, selecione:

```text
Request Manager - Local
```

Confira as variáveis:

```text
base_url=http://localhost:3333
user_password=StrongPass123
admin_email=admin@example.com
admin_password=StrongPass123
```

`admin_email` e `admin_password` precisam bater com o `.env` usado no `npm run seed:admin`.

## 4. Ordem recomendada dos testes

Execute nesta ordem:

1. `Health / Healthcheck`
2. `Auth / Register User`
3. `Auth / Login User`
4. `Auth / Get Authenticated User`
5. `Users / Get My User`
6. `Requests / Create Request`
7. `Requests / List Requests`
8. `Requests / Get Request By ID`
9. `Auth / Login Admin`
10. `Users / List Users`
11. `Users / Get User By ID`
12. `Requests / Assign Request`
13. `Requests / Change Request Status`
14. `Requests / Get Request History`

## 5. Variáveis preenchidas automaticamente

A coleção salva automaticamente:

```text
auth_token
admin_token
user_id
admin_user_id
request_id
```

Também gera e-mails únicos para o usuário de teste usando:

```text
run_suffix
user_email
```

Se quiser rodar tudo de novo com outro usuário, limpe a variável `run_suffix` no ambiente e execute `Register User` novamente.

## 6. Testar via Collection Runner

No Postman:

1. Abra a coleção `Request Manager API`.
2. Clique em `Run`.
3. Selecione o ambiente `Request Manager - Local`.
4. Mantenha a ordem padrão das requisições.
5. Execute.

Antes de usar o Runner, rode `npm run seed:admin` no terminal para garantir o admin.

## 7. Problemas comuns

### `401 UNAUTHORIZED`

O token não foi enviado ou expirou.

Rode novamente:

```text
Auth / Login User
```

ou:

```text
Auth / Login Admin
```

### `403 FORBIDDEN`

Você tentou acessar uma rota administrativa com token de usuário comum.

Use:

```text
Auth / Login Admin
```

### `EMAIL_ALREADY_EXISTS`

O e-mail já foi usado.

Limpe a variável:

```text
run_suffix
```

Depois rode novamente:

```text
Auth / Register User
```

### Admin não consegue logar

Confira se `backend/.env` possui:

```env
ADMIN_EMAIL="admin@example.com"
ADMIN_PASSWORD="StrongPass123"
```

Depois execute:

```bash
npm run seed:admin
```
