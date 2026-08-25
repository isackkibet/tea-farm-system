import { z } from 'zod';

export const createJobSchema = z.object({
  title: z.string().min(2).max(200),
  description: z.string().max(1000).optional(),
  farmName: z.string().min(1).max(200),
  location: z.string().min(1),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
  workersNeeded: z.coerce.number().int().min(1).max(100),
  expectedDate: z.coerce.date(),
  estimatedKg: z.coerce.number().positive().optional(),
  payPerKg: z.coerce.number().positive(),
});

export const listJobsSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  status: z.enum(['OPEN', 'IN_PROGRESS', 'COMPLETED', 'CANCELLED']).optional(),
  lat: z.coerce.number().optional(),
  lng: z.coerce.number().optional(),
  radiusKm: z.coerce.number().positive().default(50),
  search: z.string().optional(),
});

export const applicationSchema = z.object({
  message: z.string().max(500).optional(),
});

export const decideApplicationSchema = z.object({
  status: z.enum(['ACCEPTED', 'REJECTED']),
});

export type CreateJobInput = z.infer<typeof createJobSchema>;
export type ListJobsQuery = z.infer<typeof listJobsSchema>;
