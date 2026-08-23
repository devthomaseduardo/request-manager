import type { FastifyInstance } from 'fastify';

import { authenticate } from '../../middlewares/authenticate.js';

import { loginSchema, registerSchema } from './auth.schema.js';
import { getAuthenticatedUser, loginUser, registerUser } from './auth.service.js';

export async function authRoutes(app: FastifyInstance) {
  app.post('/register', async (request, reply) => {
    const data = registerSchema.parse(request.body);
    const user = await registerUser(data);

    return reply.status(201).send({
      user,
    });
  });

  app.post('/login', async (request) => {
    const data = loginSchema.parse(request.body);
    const user = await loginUser(data);

    const token = app.jwt.sign(
      {
        sub: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
      {
        expiresIn: '7d',
      },
    );

    return {
      token,
      user,
    };
  });

  app.get('/me', { preHandler: authenticate }, async (request) => {
    const user = await getAuthenticatedUser(request.user.sub);

    return {
      user,
    };
  });
}
