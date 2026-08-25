import { z } from 'zod';

export const createCollectionSchema = z.object({
  farmerId: z.string().cuid(),
  weightKg: z.coerce.number().positive().max(100000),
  pricePerKg: z.coerce.number().positive().max(10000),
  collectionDate: z.coerce.date().optional(),
  notes: z.string().max(500).optional(),
  paymentMode: z.enum(['paystack_mpesa']).default('paystack_mpesa'),
});

export const updateCollectionSchema = z.object({
  weightKg: z.coerce.number().positive().max(100000).optional(),
  pricePerKg: z.coerce.number().positive().max(10000).optional(),
  notes: z.string().max(500).optional(),
});

export const listCollectionsSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  farmerId: z.string().cuid().optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});

export type CreateCollectionInput = z.infer<typeof createCollectionSchema>;
export type UpdateCollectionInput = z.infer<typeof updateCollectionSchema>;
export type ListCollectionsQuery = z.infer<typeof listCollectionsSchema>;
