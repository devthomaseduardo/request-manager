import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { app } from '../app.js';

beforeAll(async () => {
  await app.ready();
});

afterAll(async () => {
  await app.close();
});

describe('GET /health', () => {
  it('retorna status ok quando o banco está acessível', async () => {
    const response = await app.inject({
      method: 'GET',
      url: '/health',
    });

    expect(response.statusCode).toBe(200);

    const body = response.json() as {
      status: string;
      database: string;
      timestamp: string;
    };

    expect(body.status).toBe('ok');
    expect(body.database).toBe('connected');
    expect(typeof body.timestamp).toBe('string');
  });
});
