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
* variáveis para conectar a API a um PostgreSQL;
* `JWT_SECRET` gerado automaticamente;
* migrations Prisma no start da aplicação;
* admin inicial no primeiro deploy;
* healthcheck em `/health`.

O plano gratuito do Render permite apenas um PostgreSQL free ativo por conta. Por isso, este Blueprint não cria banco automaticamente. Você deve informar `DATABASE_URL` manualmente usando um PostgreSQL existente.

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

O Render deve mostrar um recurso:

```text
request-manager-api
```

## 4. Variáveis solicitadas

Durante a criação do Blueprint, o Render vai pedir as variáveis com `sync: false`.

Preencha:

```text
ADMIN_EMAIL
ADMIN_PASSWORD
DATABASE_URL
```

Use um e-mail real seu para administrar a API.

Use uma senha forte. Não use senha de teste em produção.

O `JWT_SECRET` será gerado automaticamente pelo Render.

O `DATABASE_URL` deve receber a connection string do PostgreSQL.

Opções:

* usar o PostgreSQL free que você já tem no Render;
* usar um PostgreSQL externo, como Neon ou Supabase;
* apagar o banco free existente no Render e criar outro, se ele não estiver mais em uso.

Para usar um banco existente no Render:

1. Abra o banco no dashboard do Render.
2. Vá em `Connections`.
3. Copie a `External Database URL`.
4. Adicione um schema exclusivo para este projeto.
5. Cole esse valor em `DATABASE_URL`.

Exemplo sem query string:

```text
postgresql://usuario:senha@host/auditor_contatos?schema=request_manager
```

Exemplo se a URL já tiver query string:

```text
postgresql://usuario:senha@host/auditor_contatos?sslmode=require&schema=request_manager
```

Não use o schema `public` do banco `auditor_contatos`, porque ele já contém tabelas do outro projeto e o Prisma retorna `P3005`.

Para portfólio e teste, usar o mesmo PostgreSQL free em mais de um projeto é aceitável quando as tabelas não entram em conflito. Para produção real, prefira um banco separado.

Se aparecer este erro:

```text
P3005 The database schema is not empty
```

isso significa que a API está apontando para um schema que já possui tabelas. Corrija `DATABASE_URL` adicionando `?schema=request_manager` ou use um banco vazio.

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
