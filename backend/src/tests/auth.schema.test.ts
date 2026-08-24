import { describe, expect, it } from 'vitest';

import { loginSchema, registerSchema } from '../modules/auth/auth.schema.js';

describe('auth schemas', () => {
  it('aceita registro válido', () => {
    const parsed = registerSchema.parse({
      name: 'Thomas',
      email: 'thomas@example.com',
      password: 'StrongPass123',
    });

    expect(parsed.email).toBe('thomas@example.com');
  });

  it('rejeita senha curta no registro', () => {
    expect(() =>
      registerSchema.parse({
        name: 'Thomas',
        email: 'thomas@example.com',
        password: '123',
      }),
    ).toThrow();
  });

  it('aceita login válido', () => {
    const parsed = loginSchema.parse({
      email: 'thomas@example.com',
      password: 'StrongPass123',
    });

    expect(parsed.email).toBe('thomas@example.com');
  });
});
