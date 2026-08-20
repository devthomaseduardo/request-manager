import Fastify from 'fastify';

import { prisma } from './lib/prisma.js';
import { authRoutes } from './modules/auth/auth.routes.js';
import { registerErrorHandler } from './shared/errors/error-handler.js';

export const app = Fastify({
  logger: true,
});

registerErrorHandler(app);

app.get('/health', async () => {
  await prisma.$queryRaw`SELECT 1`;

  return {
    status: 'ok',
    database: 'connected',
    timestamp: new Date().toISOString(),
  };
});

app.register(authRoutes, {
  prefix: '/auth',
});

app.addHook('onClose', async () => {
  await prisma.$disconnect();
});
