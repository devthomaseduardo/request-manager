# Deploy no Render

Este guia publica a API `Request Manager` no Render usando:

```text
Fastify + Prisma + PostgreSQL
```

O repositório já possui um Blueprint:

```text
render.yaml
```

Esse arquivo cria:

* um Web Service para a API;
* um PostgreSQL gerenciado;
* `DATABASE_URL` conectado automaticamente ao banco;
* `JWT_SECRET` gerado automaticamente;
* migrations Prisma no start da aplicação;
* admin inicial no primeiro deploy;
* healthcheck em `/health`.

## 1. Antes de hospedar

Confirme que o backend compila:

```bash
cd backend
npm run check
npm run build
```

Confirme que as migrations estão versionadas:

```bash
npx prisma validate
npx prisma migrate status
```

## 2. Enviar para o GitHub

O Render lê o projeto a partir do GitHub.

Depois de validar, faça commit e push:

```bash
git add .
git commit -m "Prepara backend para deploy no Render"
git push
```

## 3. Criar o Blueprint no Render

1. Acesse `https://dashboard.render.com`.
2. Clique em `New`.
3. Escolha `Blueprint`.
4. Conecte o repositório `request-manager`.
5. Confirme que o arquivo detectado é:

```text
render.yaml
```

6. Clique para continuar.

O Render deve mostrar dois recursos:

```text
request-manager-api
request-manager-db
```

## 4. Variáveis solicitadas

Durante a criação do Blueprint, o Render vai pedir as variáveis com `sync: false`.

Preencha:

```text
ADMIN_EMAIL
ADMIN_PASSWORD
```

Use um e-mail real seu para administrar a API.

Use uma senha forte. Não use senha de teste em produção.

O `JWT_SECRET` será gerado automaticamente pelo Render.

O `DATABASE_URL` será preenchido automaticamente com a connection string interna do PostgreSQL.

## 5. Primeiro deploy

O build command configurado é:

```bash
npm ci --include=dev && npm run prisma:generate && npm run build
```

No plano free, o Render não suporta `preDeployCommand`. Por isso, as migrations rodam no start command antes da API subir:

```bash
npm run prisma:migrate:deploy && npm start
```

O hook inicial configurado é:

```bash
npm run seed:admin
```

Quando o deploy terminar, teste:

```text
https://SEU-SERVICO.onrender.com/health
```

Resposta esperada:

```json
{
  "status": "ok",
  "database": "connected",
  "timestamp": "2026-08-23T20:00:00.000Z"
}
```

## 6. Admin inicial

No primeiro deploy, o Render roda:

```bash
npm run seed:admin
```

Esse comando usa:

```text
ADMIN_EMAIL
ADMIN_PASSWORD
ADMIN_NAME
```

Se você mudar a senha do admin depois do primeiro deploy, rode manualmente `npm run seed:admin` no serviço para atualizar o usuário.

## 7. Testar no Postman

Depois que a API estiver online:

1. Importe a coleção em `docs/postman/request-manager.postman_collection.json`.
2. Importe o ambiente em `docs/postman/request-manager-local.postman_environment.json`.
3. Duplique o ambiente.
4. Troque:

```text
base_url=http://localhost:3333
```

por:

```text
base_url=https://SEU-SERVICO.onrender.com
```

5. Atualize:

```text
admin_email
admin_password
```

com as credenciais usadas no Render.

## 8. Observações importantes

* O plano gratuito do Render pode hibernar quando fica sem tráfego.
* A primeira requisição depois de um tempo parado pode demorar.
* Banco gratuito é bom para portfólio e testes, não para produção real.
* Nunca suba `.env` para o GitHub.
* O endpoint público principal para demonstração é `/health`.
* A documentação dos endpoints está em `docs/API.md`.
