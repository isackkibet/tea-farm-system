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

export type StkPushInput = z.infer<typeof stkPushSchema>;
export type PayFarmerInput = z.infer<typeof payFarmerSchema>;
