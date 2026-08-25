import { z } from 'zod';

export const rateUserSchema = z.object({
  toUserId: z.string().cuid(),
  rating: z.coerce.number().int().min(1).max(5),
  comment: z.string().max(500).optional(),
  jobId: z.string().cuid().optional(),
  collectionId: z.string().cuid().optional(),
});

export const listRatingsSchema = z.object({
  userId: z.string().cuid().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});
