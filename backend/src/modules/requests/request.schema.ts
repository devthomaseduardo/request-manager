import { z } from 'zod';

export const requestStatusValues = ['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED', 'CANCELLED'] as const;
export const requestPriorityValues = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'] as const;

export const requestStatusSchema = z.enum(requestStatusValues);
export const requestPrioritySchema = z.enum(requestPriorityValues);

const booleanQuerySchema = z.preprocess((value) => {
  if (value === 'true') return true;
  if (value === 'false') return false;

  return value;
}, z.boolean());

export const listRequestsQuerySchema = z.object({
  status: requestStatusSchema.optional(),
  priority: requestPrioritySchema.optional(),
  mine: booleanQuerySchema.optional(),
});

export const requestParamsSchema = z.object({
  id: z.string().uuid(),
});

export const createRequestSchema = z.object({
  title: z.string().trim().min(3).max(150),
  description: z.string().trim().min(10).max(5000),
  priority: requestPrioritySchema.default('MEDIUM'),
  assignedToId: z.string().uuid().optional(),
});

export const updateRequestSchema = z
  .object({
    title: z.string().trim().min(3).max(150).optional(),
    description: z.string().trim().min(10).max(5000).optional(),
    priority: requestPrioritySchema.optional(),
  })
  .refine((data) => Object.keys(data).length > 0, {
    message: 'At least one field must be provided.',
  });

export const assignRequestSchema = z.object({
  assignedToId: z.string().uuid().nullable(),
});

export const changeRequestStatusSchema = z.object({
  status: requestStatusSchema,
  note: z.string().trim().max(1000).optional(),
});

export type ListRequestsQuery = z.infer<typeof listRequestsQuerySchema>;
export type CreateRequestInput = z.infer<typeof createRequestSchema>;
export type UpdateRequestInput = z.infer<typeof updateRequestSchema>;
export type AssignRequestInput = z.infer<typeof assignRequestSchema>;
export type ChangeRequestStatusInput = z.infer<typeof changeRequestStatusSchema>;
