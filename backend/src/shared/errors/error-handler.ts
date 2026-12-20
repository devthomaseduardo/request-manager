import type { FastifyInstance } from 'fastify';
import { ZodError } from 'zod';

import { env } from '../../config/env.js';
import { AppError } from './app-error.js';

export function registerErrorHandler(app: FastifyInstance) {
  app.setErrorHandler((error, request, reply) => {
    const message = error instanceof Error ? error.message : 'Unknown error';

    if (error instanceof ZodError) {
      return reply.status(400).send({
        error: 'VALIDATION_ERROR',
        message: 'Invalid request data.',
        details: error.issues,
      });
    }

    if (error instanceof AppError) {
      return reply.status(error.statusCode).send({
        error: error.code,
        message: error.message,
        ...(error.details && {
          details: error.details,
        }),
      });
    }

    request.log.error(
      {
        err: error,
      },
      'Unhandled application error',
    );

    return reply.status(500).send({
      error: 'INTERNAL_SERVER_ERROR',
      message: 'An unexpected error occurred.',

      ...(env.NODE_ENV === 'development' && {
        debug: message,
      }),
    });
  });
}
