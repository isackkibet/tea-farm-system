import { z } from 'zod';

const kenyanPhone = z
  .string()
  .regex(/^(?:\+?254|0)(?:7|1)\d{8}$/, 'Must be a valid Kenyan phone number e.g. 0712345678');

export const updateFarmerProfileSchema = z.object({
  nationalId: z.string().min(5).max(20).optional(),
  farmName: z.string().min(2).max(120).optional(),
  farmSizeAcres: z.coerce.number().positive().max(100000).optional(),
  location: z.string().min(2).max(200).optional(),
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
  teaVariety: z.string().max(80).optional(),
  mpesaPhone: kenyanPhone.optional(),
});

export const listFarmersSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  search: z.string().max(120).optional(),
  verification: z.enum(['PENDING', 'VERIFIED', 'REJECTED']).optional(),
  lat: z.coerce.number().min(-90).max(90).optional(),
  lng: z.coerce.number().min(-180).max(180).optional(),
  radiusKm: z.coerce.number().positive().max(500).optional(),
});

export const verificationSchema = z.object({
  status: z.enum(['VERIFIED', 'REJECTED', 'PENDING']),
  reason: z.string().max(500).optional(),
});

export type UpdateFarmerProfileInput = z.infer<typeof updateFarmerProfileSchema>;
export type ListFarmersInput = z.infer<typeof listFarmersSchema>;
export type VerificationInput = z.infer<typeof verificationSchema>;
