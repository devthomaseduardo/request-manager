import { PrismaPg } from '@prisma/adapter-pg';

import { env } from '../config/env.js';
import { PrismaClient } from '../generated/prisma/client.js';

function getDatabaseSchema(connectionString: string) {
  try {
    const url = new URL(connectionString);

    return url.searchParams.get('schema') ?? 'public';
  } catch {
    return 'public';
  }
}

const schema = getDatabaseSchema(env.DATABASE_URL);

const adapter = new PrismaPg({
  connectionString: env.DATABASE_URL,
}, {
  schema,
});

export const prisma = new PrismaClient({
  adapter,
});
