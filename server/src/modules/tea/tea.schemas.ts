import { z } from 'zod';

export const createAvailabilitySchema = z.object({
  estimatedKg: z.coerce.number().positive().max(100000),
  availableDate: z.coerce.date(),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
});

export const updateAvailabilitySchema = z.object({
  estimatedKg: z.coerce.number().positive().max(100000).optional(),
  availableDate: z.coerce.date().optional(),
  status: z.enum(['AVAILABLE', 'RESERVED', 'COLLECTED', 'EXPIRED']).optional(),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
});

export const availableQuerySchema = z.object({
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  radiusKm: z.coerce.number().positive().max(500).optional(),
  minKg: z.coerce.number().positive().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export type CreateAvailabilityInput = z.infer<typeof createAvailabilitySchema>;
export type UpdateAvailabilityInput = z.infer<typeof updateAvailabilitySchema>;
export type AvailableQueryInput = z.infer<typeof availableQuerySchema>;
