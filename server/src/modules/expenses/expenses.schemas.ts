import { z } from 'zod';

export const createExpenseSchema = z.object({
  category: z.string().min(1).max(100),
  amount: z.coerce.number().positive(),
  description: z.string().max(500).optional(),
  incurredOn: z.coerce.date().optional(),
});

export const listExpensesSchema = z.object({
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
  category: z.string().optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});

export type CreateExpenseInput = z.infer<typeof createExpenseSchema>;
export type ListExpensesQuery = z.infer<typeof listExpensesSchema>;
