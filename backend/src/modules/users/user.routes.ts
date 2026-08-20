import type { FastifyInstance } from 'fastify';

import { createUserSchema } from './user.schema';
import { UserService } from './user.service';

export async function userRoutes(app: FastifyInstance) {
  const userService = new UserService();

  app.post('/users', async (request, reply) => {
    const result = createUserSchema.safeParse(request.body);

    if (!result.success) {
      return reply.status(400).send({
        message: 'Dados inválidos',
        errors: result.error.flatten().fieldErrors,
      });
    }

    try {
      const user = await userService.create(result.data);

      return reply.status(201).send(user);
    } catch (error) {
      if (error instanceof Error && error.message === 'E-mail já cadastrado') {
        return reply.status(409).send({
          message: error.message,
        });
      }

      request.log.error(error);

      return reply.status(500).send({
        message: 'Erro interno do servidor',
      });
    }
  });
}
