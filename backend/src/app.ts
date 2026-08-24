import cors from '@fastify/cors';
import fastifyJwt from '@fastify/jwt';
import Fastify from 'fastify';

import { env } from './config/env.js';
import { prisma } from './lib/prisma.js';
import { authRoutes } from './modules/auth/auth.routes.js';
import { requestRoutes } from './modules/requests/request.routes.js';
import { userRoutes } from './modules/users/user.routes.js';
import { registerSwagger } from './plugins/swagger.js';
import { registerErrorHandler } from './shared/errors/error-handler.js';

export const app = Fastify({
  logger: env.NODE_ENV !== 'test',
});

registerErrorHandler(app);

await registerSwagger(app);

app.register(cors, {
  origin: true,
});

app.register(fastifyJwt, {
  secret: env.JWT_SECRET,
});

app.get(
  '/health',
  {
    schema: {
      tags: ['health'],
      summary: 'Healthcheck da API e do banco',
      response: {
        200: {
          type: 'object',
          properties: {
            status: { type: 'string' },
            database: { type: 'string' },
            timestamp: { type: 'string' },
          },
        },
      },
    },
  },
  async () => {
    await prisma.$queryRaw`SELECT 1`;

    return {
      status: 'ok',
      database: 'connected',
      timestamp: new Date().toISOString(),
    };
  },
);

app.register(authRoutes, {
  prefix: '/auth',
});

app.register(userRoutes, {
  prefix: '/users',
});

app.register(requestRoutes, {
  prefix: '/requests',
});

app.addHook('onClose', async () => {
  await prisma.$disconnect();
});
