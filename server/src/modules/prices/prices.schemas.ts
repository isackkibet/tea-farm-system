import { z } from 'zod';

export const setPriceSchema = z.object({
  pricePerKg: z.coerce.number().positive().max(10000),
});

export type SetPriceInput = z.infer<typeof setPriceSchema>;
