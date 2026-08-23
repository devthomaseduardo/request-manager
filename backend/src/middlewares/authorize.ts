import type { FastifyReply, FastifyRequest } from 'fastify';

type UserRole = 'USER' | 'ADMIN';

export function authorize(allowedRoles: UserRole[]) {
  return async function (request: FastifyRequest, reply: FastifyReply) {
    const role = request.user.role;

    if (!allowedRoles.includes(role)) {
      return reply.status(403).send({
        error: 'FORBIDDEN',
        message: 'You do not have permission to access this resource.',
      });
    }
  };
}
