import { z } from 'zod';

export const rangeSchema = z.object({
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});

export type RangeQuery = z.infer<typeof rangeSchema>;
