import { z } from 'zod';

export const activityTypeEnum = z.enum([
  'FERTILIZER', 'SPRAYING', 'WEEDING', 'PRUNING', 'PLANTING',
  'HARVESTING', 'SOIL_TREATMENT', 'MAINTENANCE', 'OTHER',
]);

export const createActivitySchema = z.object({
  farmId: z.string().min(1),
  fieldId: z.string().nullable().optional(),
  activityType: activityTypeEnum,
  description: z.string().max(500).optional(),
  date: z.string().min(1),
  cost: z.coerce.number().min(0).optional(),
  workerIds: z.array(z.string()).optional(),
});

export const updateActivitySchema = z.object({
  fieldId: z.string().nullable().optional(),
  activityType: activityTypeEnum.optional(),
  description: z.string().max(500).optional(),
  date: z.string().min(1).optional(),
  cost: z.coerce.number().min(0).optional(),
  workerIds: z.array(z.string()).optional(),
});

export type CreateActivityInput = z.infer<typeof createActivitySchema>;
export type UpdateActivityInput = z.infer<typeof updateActivitySchema>;
