import { z } from 'zod';

export const createRequestSchema = z.object({
  buyerId: z.string().cuid(),
  estimatedKg: z.coerce.number().positive().max(100000),
  requestedDate: z.coerce.date(),
  location: z.string().max(200).optional(),
});

export const updateRequestStatusSchema = z.object({
  status: z.enum(['ACCEPTED', 'ON_THE_WAY', 'COLLECTED', 'CANCELLED']),
});

export const listRequestsSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  status: z.enum(['PENDING', 'ACCEPTED', 'ON_THE_WAY', 'COLLECTED', 'CANCELLED']).optional(),
});

export type CreateRequestInput = z.infer<typeof createRequestSchema>;
export type ListRequestsQuery = z.infer<typeof listRequestsSchema>;
