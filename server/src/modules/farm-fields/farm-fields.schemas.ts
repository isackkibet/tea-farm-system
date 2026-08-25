import { z } from 'zod';

export const createFieldSchema = z.object({
  farmId: z.string().min(1),
  name: z.string().min(1).max(120),
  areaAcres: z.coerce.number().positive().optional(),
  teaVariety: z.string().max(80).optional(),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
  notes: z.string().max(500).optional(),
});

export const updateFieldSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  areaAcres: z.coerce.number().positive().optional(),
  teaVariety: z.string().max(80).optional(),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
  notes: z.string().max(500).optional(),
});

export type CreateFieldInput = z.infer<typeof createFieldSchema>;
export type UpdateFieldInput = z.infer<typeof updateFieldSchema>;
