import type { FastifyInstance } from 'fastify';

import { authenticate } from '../../middlewares/authenticate';
import { loginSchema, registerSchema } from './auth.schema';
import { AuthService } from './auth.service';

export async function authRoutes(app: FastifyInstance) {
  const authService = new AuthService();

  app.post('/register', async (request, reply) => {
    const result = registerSchema.safeParse(request.body);

    if (!result.success) {
      const errors = result.error.flatten();

      return reply.status(400).send({
        message: 'Dados inválidos',
        fieldErrors: errors.fieldErrors,
        formErrors: errors.formErrors,
      });
    }

    try {
      const user = await authService.register(result.data);

      return reply.status(201).send(user);
    } catch (error) {
      if (error instanceof Error && error.message === 'EMAIL_ALREADY_EXISTS') {
        return reply.status(409).send({
          message: 'E-mail já cadastrado',
        });
      }

      request.log.error(error);

      return reply.status(500).send({
        message: 'Erro interno do servidor',
      });
    }
  });

  app.post('/login', async (request, reply) => {
    const result = loginSchema.safeParse(request.body);

    if (!result.success) {
      const errors = result.error.flatten();

      return reply.status(400).send({
        message: 'Dados inválidos',
        fieldErrors: errors.fieldErrors,
        formErrors: errors.formErrors,
      });
    }

    try {
      const user = await authService.login(result.data);

      const token = app.jwt.sign({
        sub: user.id,
        role: user.role,
      });

      return reply.status(200).send({
        token,
        user: {
          id: user.id,
          name: user.name,
          email: user.email,
          role: user.role,
        },
      });
    } catch (error) {
      if (error instanceof Error && error.message === 'INVALID_CREDENTIALS') {
        return reply.status(401).send({
          message: 'E-mail ou senha inválidos',
        });
      }

      request.log.error(error);

      return reply.status(500).send({
        message: 'Erro interno do servidor',
      });
    }
  });

  app.get(
    '/me',
    {
      preHandler: authenticate,
    },
    async (request, reply) => {
      try {
        const user = await authService.me(request.user.sub);

        return reply.status(200).send({
          user,
        });
      } catch (error) {
        if (error instanceof Error && error.message === 'USER_NOT_FOUND') {
          return reply.status(404).send({
            message: 'Usuário não encontrado',
          });
        }

        request.log.error(error);

        return reply.status(500).send({
          message: 'Erro interno do servidor',
        });
      }
    },
  );
}
