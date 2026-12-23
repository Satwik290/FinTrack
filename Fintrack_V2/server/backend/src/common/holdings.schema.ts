import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';
import { latestToday } from './dates';

// Money in cents is stored in a 32-bit column; anything larger crashed the request.
const MAX_CENTS = 2_147_483_647;
const cents = z.number().int().positive().max(MAX_CENTS, 'Amount is too large');
const quantity = z.number().positive().max(1e12);
const text = z.string().trim().min(1).max(200);
const day = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD');
const pastDay = day.refine((d) => d <= latestToday(), 'Date cannot be in the future');

export const stockSchema = z.object({
  ticker: text,
  exchange: z.enum(['NSE', 'US', 'CRYPTO']),
  companyName: text,
  quantity,
  avgBuyPrice: quantity,
});

const fund = {
  schemeCode: text,
  schemeName: z.string().trim().min(1).max(300),
  fundHouse: z.string().max(200).optional(),
  category: z.string().max(100).optional(),
};

export const lumpsumSchema = z.object({
  ...fund,
  units: quantity,
  avgNAV: quantity,
  investedAt: pastDay.optional(),
});

export const sipSchema = z.object({
  ...fund,
  sipAmount: z.number().positive().max(1e10),
  sipDay: z.number().int().min(1).max(28),
  sipStartDate: day,
  units: quantity.optional(),
  avgNAV: quantity.optional(),
});

export const assetSchema = z.object({
  name: text,
  type: text,
  ticker: z.string().max(30).optional(),
  quantity: quantity.optional(),
  currentValueInCents: cents,
  isLiquid: z.boolean().nullish(),
});

export const liabilitySchema = z
  .object({
    loanName: text,
    category: z.enum(['Home Loan', 'Car Loan', 'Personal Loan', 'Education Loan', 'Credit Card', 'Other']),
    totalPrincipalInCents: cents,
    interestRate: z.number().min(0).max(100),
    // Zero is a paid-off loan.
    remainingBalanceInCents: z.number().int().min(0).max(MAX_CENTS),
    emiInCents: cents.optional(),
    creditLimitInCents: cents.optional(),
    dueDate: z.string().max(10).optional(),
  })
  .refine((l) => l.category === 'Credit Card' || l.remainingBalanceInCents <= l.totalPrincipalInCents, {
    message: 'Remaining balance cannot be more than the loan amount',
    path: ['remainingBalanceInCents'],
  });

export const insuranceSchema = z.object({
  type: z.enum(['TERM_LIFE', 'HEALTH', 'MOTOR', 'HOME']),
  policyName: text,
  provider: text,
  // Stored as BigInt, so only JavaScript's own limit applies.
  sumInsuredInCents: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
  premiumInCents: z.number().int().positive().max(Number.MAX_SAFE_INTEGER),
  frequency: z.enum(['ANNUAL', 'SEMI_ANNUAL', 'QUARTERLY', 'MONTHLY']),
  startDate: day,
});

export class StockDto extends createZodDto(stockSchema) {}
export class LumpsumDto extends createZodDto(lumpsumSchema) {}
export class SipDto extends createZodDto(sipSchema) {}
export class AssetDto extends createZodDto(assetSchema) {}
export class LiabilityDto extends createZodDto(liabilitySchema) {}
export class InsuranceDto extends createZodDto(insuranceSchema) {}
