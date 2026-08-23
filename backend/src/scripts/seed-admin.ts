import bcrypt from 'bcrypt';

import { prisma } from '../lib/prisma.js';

const adminName = process.env.ADMIN_NAME ?? 'Admin';
const adminEmail = process.env.ADMIN_EMAIL;
const adminPassword = process.env.ADMIN_PASSWORD;

if (!adminEmail || !adminPassword) {
  console.error('ADMIN_EMAIL and ADMIN_PASSWORD are required to seed an admin user.');
  process.exit(1);
}

const passwordHash = await bcrypt.hash(adminPassword, 12);

const admin = await prisma.user.upsert({
  where: {
    email: adminEmail,
  },
  update: {
    name: adminName,
    passwordHash,
    role: 'ADMIN',
  },
  create: {
    name: adminName,
    email: adminEmail,
    passwordHash,
    role: 'ADMIN',
  },
  select: {
    id: true,
    name: true,
    email: true,
    role: true,
  },
});

console.log(`Admin ready: ${admin.email} (${admin.role})`);

await prisma.$disconnect();
