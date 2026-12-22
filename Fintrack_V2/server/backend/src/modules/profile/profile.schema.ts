import { z } from 'zod';

export const profileSchema = z.object({
  birthYear: z.number().int().min(1900).max(new Date().getFullYear()).nullable().optional(),
  riskProfile: z.enum(['conservative', 'balanced', 'growth']).nullable().optional(),
  incomeType: z.enum(['salaried', 'self_employed', 'business']).nullable().optional(),
  dependents: z.number().int().min(0).max(20).nullable().optional(),
  retirementAge: z.number().int().min(40).max(80).nullable().optional(),
  region: z.string().length(2).toUpperCase().optional(),
  currency: z.string().length(3).toUpperCase().optional(),
  confirmedNoLoans: z.boolean().optional(),
  confirmedNoInsurance: z.boolean().optional(),
});
export type ProfileInput = z.infer<typeof profileSchema>;

export const creditScoreSchema = z.object({
  score: z.number().int(),
  bureau: z.string().min(1).max(20).optional(),
});

export const DOC_KINDS = ['will', 'insurance', 'tax', 'property', 'bank', 'investment'] as const;
export const documentNoteSchema = z.object({
  kind: z.enum(DOC_KINDS),
  location: z.string().trim().min(1).max(200),
});
