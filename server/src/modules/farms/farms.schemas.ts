import { z } from 'zod';

export const createFarmSchema = z.object({
  name: z.string().min(2).max(120),
  sizeAcres: z.coerce.number().positive().max(100000).optional(),
  location: z.string().min(2).max(200),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
  teaVariety: z.string().max(80).optional(),
});

export const updateFarmSchema = createFarmSchema.partial();

export type CreateFarmInput = z.infer<typeof createFarmSchema>;
export type UpdateFarmInput = z.infer<typeof updateFarmSchema>;
