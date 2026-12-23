import { z } from 'zod';

export const txnSchema = z.object({
  type: z.enum(['income', 'expense']),
  amount: z.coerce.number().positive('Amount must be positive'),
  category: z.string().min(1, 'Pick a category'),
  merchant: z.string().trim().min(1, 'Merchant is required'),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Pick a date')
    .refine((d) => d <= new Date().toLocaleDateString('en-CA'), 'Date cannot be in the future'),
  note: z.string().optional(),
  // '' = not sure; the server then infers active or passive from the category.
  stream: z.enum(['active', 'passive', '']).nullish().transform((v) => v || undefined),
});

export type TxnForm = z.infer<typeof txnSchema>;
