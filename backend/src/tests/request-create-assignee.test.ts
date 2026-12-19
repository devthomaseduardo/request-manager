import { randomUUID } from 'node:crypto';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { app } from '../app.js';
import { prisma } from '../lib/prisma.js';

const runId = randomUUID();

let adminToken: string;
let userToken: string;
let userId: string;
let assigneeId: string;

const createdUserIds: string[] = [];

async function createUser(role: 'USER' | 'ADMIN', label: string) {
  const user = await prisma.user.create({
    data: {
      name: `${label} ${runId}`,
      email: `${label}-${runId}@example.com`,
      passwordHash: 'not-used-in-this-test',
      role,
    },
  });

  createdUserIds.push(user.id);

  return user;
}

function tokenFor(user: { id: string; name: string; email: string; role: 'USER' | 'ADMIN' }) {
  return app.jwt.sign({
    sub: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
  });
}

beforeAll(async () => {
  await app.ready();

  const admin = await createUser('ADMIN', 'admin');
  const user = await createUser('USER', 'user');
  const assignee = await createUser('USER', 'assignee');

  adminToken = tokenFor(admin);
  userToken = tokenFor(user);
  userId = user.id;
  assigneeId = assignee.id;
});

afterAll(async () => {
  await prisma.request.deleteMany({
    where: {
      createdById: {
        in: createdUserIds,
      },
    },
  });

  await prisma.user.deleteMany({
    where: {
      id: {
        in: createdUserIds,
      },
    },
  });

  await app.close();
});

const baseBody = {
  title: 'Impressora parada',
  description: 'A impressora do segundo andar não imprime desde ontem.',
};

describe('POST /requests com responsável', () => {
  it('recusa com 403 quando um usuário comum manda assignedToId e não cria nada', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/requests',
      headers: {
        authorization: `Bearer ${userToken}`,
      },
      payload: {
        ...baseBody,
        assignedToId: assigneeId,
      },
    });

    expect(response.statusCode).toBe(403);
    expect(response.json()).toMatchObject({ error: 'FORBIDDEN' });

    const count = await prisma.request.count({
      where: {
        createdById: userId,
      },
    });

    expect(count).toBe(0);
  });

  it('deixa o usuário comum criar sem responsável', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/requests',
      headers: {
        authorization: `Bearer ${userToken}`,
      },
      payload: baseBody,
    });

    expect(response.statusCode).toBe(201);

    const body = response.json() as { request: { assignedToId: string | null } };

    expect(body.request.assignedToId).toBeNull();
  });

  it('deixa o administrador criar já com responsável', async () => {
    const response = await app.inject({
      method: 'POST',
      url: '/requests',
      headers: {
        authorization: `Bearer ${adminToken}`,
      },
      payload: {
        ...baseBody,
        assignedToId: assigneeId,
      },
    });

    expect(response.statusCode).toBe(201);

    const body = response.json() as { request: { assignedToId: string | null } };

    expect(body.request.assignedToId).toBe(assigneeId);
  });
});
