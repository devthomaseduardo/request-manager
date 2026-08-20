import bcrypt from 'bcrypt';

import { prisma } from '../../lib/prisma.js';
import { AppError } from '../../shared/errors/app-error.js';

import type { RegisterInput } from './auth.schema.js';

export async function registerUser(data: RegisterInput) {
  const existingUser = await prisma.user.findUnique({
    where: {
      email: data.email,
    },
  });

  if (existingUser) {
    throw new AppError('EMAIL_ALREADY_EXISTS', 409, 'A user with this email already exists.');
  }

  const passwordHash = await bcrypt.hash(data.password, 12);

  return prisma.user.create({
    data: {
      name: data.name,
      email: data.email,
      passwordHash,
    },
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      createdAt: true,
    },
  });
}
