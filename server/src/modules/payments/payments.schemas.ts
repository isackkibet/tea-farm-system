import { z } from 'zod';

const kenyanPhone = z
  .string()
  .regex(/^(?:\+?254|0)(?:7|1)\d{8}$/, 'Must be a valid Kenyan phone number e.g. 0712345678');

export const stkPushSchema = z.object({
  amount: z.coerce.number().positive().max(1_000_000),
  phone: kenyanPhone,
  purpose: z.string().max(200).optional(),
  teaCollectionId: z.string().cuid().optional(),
});

export const payFarmerSchema = z.object({
  teaCollectionId: z.string().cuid(),
});

export const listPaymentsSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  status: z.enum(['PENDING', 'PROCESSING', 'SUCCESS', 'FAILED', 'CANCELLED']).optional(),
  direction: z.enum(['INCOMING', 'OUTGOING']).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});

export type StkPushInput = z.infer<typeof stkPushSchema>;
export type PayFarmerInput = z.infer<typeof payFarmerSchema>;
export type ListPaymentsQuery = z.infer<typeof listPaymentsSchema>;
