import '@fastify/jwt';

import type { AuthenticatedUser } from '../shared/types/auth.js';

declare module '@fastify/jwt' {
  interface FastifyJWT {
    payload: AuthenticatedUser;
    user: AuthenticatedUser;
  }
}
