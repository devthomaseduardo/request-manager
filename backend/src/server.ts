import 'dotenv/config';

import cors from '@fastify/cors';
import jwt from '@fastify/jwt';
import Fastify from 'fastify';

import { prisma } from './lib/prisma';
import { authRoutes } from './modules/auth/auth.routes';
import { categoryRoutes } from './modules/categories/category.routes';

const app = Fastify({
  logger: true,
});

async function start() {
  const jwtSecret = process.env.JWT_SECRET;

  if (!jwtSecret) {
    throw new Error('JWT_SECRET não configurado');
  }

  await app.register(cors, {
    origin: true,
  });

  await app.register(jwt, {
    secret: jwtSecret,
  });

  await app.register(authRoutes, {
    prefix: '/auth',
  });

  await app.register(categoryRoutes, {
    prefix: '/categories',
  });

  app.get('/health', async () => {
    await prisma.$queryRaw`SELECT 1`;

    return {
      status: 'ok',
      database: 'connected',
    };
  });

  try {
    await app.listen({
      port: 3333,
      host: '0.0.0.0',
    });

    console.log('Servidor rodando na porta 3333');
  } catch (error) {
    app.log.error(error);
    process.exit(1);
  }
}

start();
