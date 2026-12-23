import { z } from 'zod';
import { latestToday } from '../../common/dates';

export const createTransactionSchema = z.object({
  amount: z.number().positive(),
  category: z.string(),
  type: z.enum(['income', 'expense']),
  merchant: z.string(),
  date: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}/, 'Use YYYY-MM-DD')
    .refine((d) => d.slice(0, 10) <= latestToday(), 'Date cannot be in the future'),
  note: z.string().optional(),
  stream: z.enum(['active', 'passive']).optional(),
});
