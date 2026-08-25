import { z } from 'zod';

const kenyanPhone = z
  .string()
  .regex(/^(?:\+?254|0)(?:7|1)\d{8}$/, 'Must be a valid Kenyan phone number e.g. 0712345678');

export const registerSchema = z.object({
  name: z.string().min(2).max(120),
  email: z.string().email(),
  phone: kenyanPhone,
  password: z.string().min(8).max(72),
  role: z.enum(['FARMER', 'BUYER', 'PLUCKER', 'MANAGER']),
});

export const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
