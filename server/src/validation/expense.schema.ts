import { z } from 'zod';

const splitMemberSchema = z.object({
  userId: z.string().min(1, 'User ID is required'),
  amount: z.number().int().nonnegative().optional(),
  percentage: z.number().min(0).max(100).optional(),
  shares: z.number().int().nonnegative().optional(),
});

export const createExpenseSchema = z.object({
  description: z.string().min(1, 'Description is required').max(150),
  amount: z.number().int().positive('Amount must be a positive integer in paise'),
  category: z.enum(['FOOD', 'TRANSPORT', 'UTILITIES', 'ENTERTAINMENT', 'SHOPPING', 'OTHER']).default('OTHER'),
  splitType: z.enum(['EQUAL', 'EXACT', 'PERCENTAGE', 'SHARES']).default('EQUAL'),
  paidById: z.string().min(1, 'Payer ID is required'),
  expenseDate: z.string().datetime().optional().or(z.date().optional()),
  splits: z.array(splitMemberSchema).min(1, 'At least one participant is required in splits'),
});

export const updateExpenseSchema = z.object({
  description: z.string().min(1).max(150).optional(),
  amount: z.number().int().positive().optional(),
  category: z.enum(['FOOD', 'TRANSPORT', 'UTILITIES', 'ENTERTAINMENT', 'SHOPPING', 'OTHER']).optional(),
  splitType: z.enum(['EQUAL', 'EXACT', 'PERCENTAGE', 'SHARES']).optional(),
  paidById: z.string().min(1).optional(),
  expenseDate: z.string().datetime().optional().or(z.date().optional()),
  splits: z.array(splitMemberSchema).min(1).optional(),
});

export const expenseQuerySchema = z.object({
  search: z.string().optional(),
  category: z.enum(['FOOD', 'TRANSPORT', 'UTILITIES', 'ENTERTAINMENT', 'SHOPPING', 'OTHER']).optional(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
  page: z.coerce.number().int().positive().default(1),
  limit: z.coerce.number().int().positive().max(100).default(20),
});

export type CreateExpenseInput = z.infer<typeof createExpenseSchema>;
export type UpdateExpenseInput = z.infer<typeof updateExpenseSchema>;
export type ExpenseQueryParams = z.infer<typeof expenseQuerySchema>;
