import type { FastifyInstance } from 'fastify';
import { z } from 'zod';

import { authenticate } from '../../middlewares/authenticate.js';
import { authorize } from '../../middlewares/authorize.js';

import { UserService } from './user.service.js';

const userParamsSchema = z.object({
  id: z.string().uuid(),
});

export async function userRoutes(app: FastifyInstance) {
  const userService = new UserService();

  app.addHook('preHandler', authenticate);

  app.get('/me', async (request) => {
    const user = await userService.findById(request.user.sub);

    return {
      user,
    };
  });

  app.get('/', { preHandler: authorize(['ADMIN']) }, async () => {
    const users = await userService.list();

    return {
      users,
    };
  });

  app.get('/:id', { preHandler: authorize(['ADMIN']) }, async (request) => {
    const { id } = userParamsSchema.parse(request.params);
    const user = await userService.findById(id);

    return {
      user,
    };
  });
}
