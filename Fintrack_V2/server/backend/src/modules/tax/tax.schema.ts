import { z } from 'zod';

const money = z.number().min(0).finite();

export const taxProfileSchema = z.object({
  regime: z.enum(['old', 'new']).nullable().optional(),
  grossAnnualIncome: money.nullable().optional(),
  deductionsDeclared: z.record(z.string().max(20), money).nullable().optional(),
  presumptive: z.boolean().optional(),
  presumptiveRate: z.number().min(0).max(100).nullable().optional(),
  financialYear: z.string().regex(/^\d{4}-\d{2}$/),
});

export const RETIREMENT_TYPES = ['EPF', 'PPF', 'NPS', 'OTHER'] as const;
export const retirementAccountSchema = z.object({
  type: z.enum(RETIREMENT_TYPES),
  balance: money,
  monthlyContribution: money.nullable().optional(),
});

export const ESTATE_KINDS = ['will', 'bank', 'mutual-fund', 'demat', 'insurance', 'epf'] as const;
export const estateItemSchema = z.object({
  kind: z.enum(ESTATE_KINDS),
  label: z.string().trim().min(1).max(80),
  hasNominee: z.boolean().optional(),
  nomineeName: z.string().trim().max(80).nullable().optional(),
  // string in, Date out: a bare z.date() cannot go into Swagger's JSON Schema
  lastReviewed: z.union([z.iso.date(), z.iso.datetime({ offset: true })]).pipe(z.coerce.date()).nullable().optional(),
});
export const estateItemPatchSchema = estateItemSchema.partial();

export const retirementAgeSchema = z.number().int().min(40).max(80).nullable();
