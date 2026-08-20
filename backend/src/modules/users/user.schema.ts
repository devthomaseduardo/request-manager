import { z } from 'zod';

export const createUserSchema = z.object({
  name: z
    .string()
    .min(3, 'Nome precisa ter pelo menos 3 caracteres')
    .max(100, 'Nome precisa ter no máximo 100 caracteres'),

  email: z.string().email('E-mail inválido'),

  password: z.string().min(6, 'Senha precisa ter pelo menos 6 caracteres'),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
