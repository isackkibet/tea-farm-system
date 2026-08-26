import { z } from 'zod';

export const createPaymentSchema = z.object({
  workerId: z.string().cuid(),
  farmId: z.string().cuid(),
  amount: z.coerce.number().min(0).max(10000000),
  bonus: z.coerce.number().min(0).max(10000000).default(0),
  period: z.string().max(100).optional(),
  description: z.string().max(500).optional(),
});

export const listPaymentsSchema = z.object({
  farmId: z.string().cuid().optional(),
  workerId: z.string().cuid().optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});

export type CreatePaymentInput = z.infer<typeof createPaymentSchema>;
export type ListPaymentsQuery = z.infer<typeof listPaymentsSchema>;
