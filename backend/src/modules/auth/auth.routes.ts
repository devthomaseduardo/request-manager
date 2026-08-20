import type { FastifyInstance } from 'fastify';
import { ZodError } from 'zod';

import { registerSchema } from './auth.schema.js';
import { registerUser } from './auth.service.js';

export async function authRoutes(app: FastifyInstance) {
  app.post('/register', async (request, reply) => {
    try {
      const data = registerSchema.parse(request.body);

      const user = await registerUser(data);

      return reply.status(201).send({
        user,
      });
    } catch (error) {
      if (error instanceof ZodError) {
        return reply.status(400).send({
          error: 'VALIDATION_ERROR',
          message: 'Invalid request data.',
          details: error.issues,
        });
      }

      if (error instanceof Error && error.message === 'EMAIL_ALREADY_EXISTS') {
        return reply.status(409).send({
          error: 'EMAIL_ALREADY_EXISTS',
          message: 'A user with this email already exists.',
        });
      }

      throw error;
    }
  });
}
