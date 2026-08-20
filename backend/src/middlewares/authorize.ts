import type { FastifyReply, FastifyRequest } from 'fastify';

type UserRole = 'USER' | 'AGENT' | 'ADMIN';

export function authorize(allowedRoles: UserRole[]) {
  return async function (request: FastifyRequest, reply: FastifyReply) {
    const role = request.user.role as UserRole;

    if (!allowedRoles.includes(role)) {
      return reply.status(403).send({
        message: 'Acesso negado',
      });
    }
  };
}
