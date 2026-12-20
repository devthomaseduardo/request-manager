import { randomUUID } from 'node:crypto';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { app } from '../app.js';
import { prisma } from '../lib/prisma.js';
import { allowedStatusTransitions } from '../modules/requests/request.service.js';

type Status = 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'CLOSED' | 'CANCELLED';

const statuses: Status[] = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'CANCELLED'];

const runId = randomUUID();

let adminId: string;
let adminToken: string;

beforeAll(async () => {
  await app.ready();

  const admin = await prisma.user.create({
    data: {
      name: `admin ${runId}`,
      email: `admin-status-${runId}@example.com`,
      passwordHash: 'not-used-in-this-test',
      role: 'ADMIN',
    },
  });

  adminId = admin.id;
  adminToken = app.jwt.sign({
    sub: admin.id,
    name: admin.name,
    email: admin.email,
    role: 'ADMIN',
  });
});

afterAll(async () => {
  await prisma.request.deleteMany({
    where: {
      createdById: adminId,
    },
  });

  await prisma.user.delete({
    where: {
      id: adminId,
    },
  });

  await app.close();
});

async function createRequestWithStatus(status: Status) {
  return prisma.request.create({
    data: {
      title: `Solicitação em ${status}`,
      description: 'Solicitação criada direto no banco para testar o fluxo.',
      status,
      createdById: adminId,
    },
  });
}

function changeStatus(id: string, status: Status) {
  return app.inject({
    method: 'PATCH',
    url: `/requests/${id}/status`,
    headers: {
      authorization: `Bearer ${adminToken}`,
    },
    payload: {
      status,
    },
  });
}

const expectedAllowed: Record<Status, Status[]> = {
  OPEN: ['IN_PROGRESS', 'CANCELLED'],
  IN_PROGRESS: ['RESOLVED', 'OPEN', 'CANCELLED'],
  RESOLVED: ['CLOSED', 'IN_PROGRESS'],
  CLOSED: [],
  CANCELLED: [],
};

const transitions = statuses.flatMap((from) =>
  statuses.filter((to) => to !== from).map((to) => ({ from, to, allowed: expectedAllowed[from].includes(to) })),
);

describe('PATCH /requests/:id/status', () => {
  it('usa o mapa de transições combinado', () => {
    expect(allowedStatusTransitions).toEqual(expectedAllowed);
  });

  it.each(transitions.filter((transition) => transition.allowed))(
    'permite $from para $to e grava no histórico',
    async ({ from, to }) => {
      const request = await createRequestWithStatus(from);

      const response = await changeStatus(request.id, to);

      expect(response.statusCode).toBe(200);

      const body = response.json() as { request: { status: Status; closedAt: string | null } };

      expect(body.request.status).toBe(to);

      if (to === 'CLOSED' || to === 'CANCELLED') {
        expect(body.request.closedAt).not.toBeNull();
      } else {
        expect(body.request.closedAt).toBeNull();
      }

      const history = await prisma.requestHistory.findMany({
        where: {
          requestId: request.id,
        },
      });

      expect(history).toHaveLength(1);
      expect(history[0]).toMatchObject({ fromStatus: from, toStatus: to });
    },
  );

  it.each(transitions.filter((transition) => !transition.allowed))(
    'recusa $from para $to com 409 e não muda nada',
    async ({ from, to }) => {
      const request = await createRequestWithStatus(from);

      const response = await changeStatus(request.id, to);

      expect(response.statusCode).toBe(409);
      expect(response.json()).toMatchObject({
        error: 'INVALID_STATUS_TRANSITION',
        details: {
          from,
          to,
          allowed: expectedAllowed[from],
        },
      });

      const stored = await prisma.request.findUniqueOrThrow({
        where: {
          id: request.id,
        },
        include: {
          history: true,
        },
      });

      expect(stored.status).toBe(from);
      expect(stored.history).toHaveLength(0);
    },
  );

  it('continua recusando a mesma situação com REQUEST_STATUS_UNCHANGED', async () => {
    const request = await createRequestWithStatus('OPEN');

    const response = await changeStatus(request.id, 'OPEN');

    expect(response.statusCode).toBe(409);
    expect(response.json()).toMatchObject({ error: 'REQUEST_STATUS_UNCHANGED' });
  });
});
