import { z } from 'zod';

export const createCategorySchema = z.object({
  name: z
    .string()
    .min(2, 'Nome precisa ter pelo menos 2 caracteres')
    .max(100, 'Nome precisa ter no máximo 100 caracteres'),

  description: z.string().max(255, 'Descrição precisa ter no máximo 255 caracteres').optional(),
});

export const updateCategorySchema = createCategorySchema.partial();

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;

export type UpdateCategoryInput = z.infer<typeof updateCategorySchema>;
