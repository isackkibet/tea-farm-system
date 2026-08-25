import { z } from 'zod';

const kenyanPhone = z
  .string()
  .regex(/^(?:\+?254|0)(?:7|1)\d{8}$/, 'Must be a valid Kenyan phone number e.g. 0712345678');

export const pluckerProfileSchema = z.object({
  experienceYears: z.coerce.number().int().min(0).max(60).optional(),
  dailyCapacityKg: z.coerce.number().positive().optional(),
  location: z.string().min(1).optional(),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
  mpesaPhone: kenyanPhone.optional(),
  available: z.boolean().optional(),
});

export const scheduleSchema = z.object({
  dayOfWeek: z.coerce.number().int().min(0).max(6),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
});

export const listPluckersSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  search: z.string().optional(),
  lat: z.coerce.number().optional(),
  lng: z.coerce.number().optional(),
  radiusKm: z.coerce.number().positive().default(50),
  available: z.coerce.boolean().optional(),
});

export type PluckerProfileInput = z.infer<typeof pluckerProfileSchema>;
export type ScheduleInput = z.infer<typeof scheduleSchema>;
export type ListPluckersQuery = z.infer<typeof listPluckersSchema>;
