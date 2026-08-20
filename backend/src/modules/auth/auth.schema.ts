import { z } from 'zod';

export const registerSchema = z.object({
  name: z
    .string()
    .min(3, 'Nome precisa ter pelo menos 3 caracteres')
    .max(100, 'Nome precisa ter no máximo 100 caracteres'),

  email: z.string().email('E-mail inválido'),

  password: z.string().min(6, 'A senha precisa ter pelo menos 6 caracteres'),
});

export const loginSchema = z.object({
  email: z.string().email('E-mail inválido'),

  password: z.string().min(1, 'Senha obrigatória'),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
