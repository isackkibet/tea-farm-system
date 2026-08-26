import { z } from 'zod';

export const createFactorySchema = z.object({
  farmId: z.string().cuid(),
  name: z.string().min(1).max(100),
  location: z.string().max(200).optional(),
  pluckingPricePerKg: z.coerce.number().min(0).max(1000),
  factoryPricePerKg: z.coerce.number().min(0).max(1000),
  notes: z.string().max(500).optional(),
});

export const updateFactorySchema = z.object({
  name: z.string().min(1).max(100).optional(),
  location: z.string().max(200).optional(),
  pluckingPricePerKg: z.coerce.number().min(0).max(1000).optional(),
  factoryPricePerKg: z.coerce.number().min(0).max(1000).optional(),
  notes: z.string().max(500).optional(),
  active: z.boolean().optional(),
});

export type CreateFactoryInput = z.infer<typeof createFactorySchema>;
export type UpdateFactoryInput = z.infer<typeof updateFactorySchema>;
