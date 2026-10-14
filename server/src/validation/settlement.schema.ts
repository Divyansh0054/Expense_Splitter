import { z } from 'zod';

export const createSettlementSchema = z.object({
  payerId: z.string().min(1, 'Payer ID is required'),
  payeeId: z.string().min(1, 'Payee ID is required'),
  amount: z.number().int().positive('Amount must be a positive integer in paise'),
  note: z.string().max(200).optional(),
  settledAt: z.string().datetime().optional().or(z.date().optional()),
}).refine((data) => data.payerId !== data.payeeId, {
  message: 'Payer and payee cannot be the same user',
  path: ['payeeId'],
});

export type CreateSettlementInput = z.infer<typeof createSettlementSchema>;
