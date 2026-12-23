import type { InputDef, Values } from './types.ts';

export function validate(inputs: InputDef[], v: Values): string | null {
  for (const i of inputs) {
    const x = v[i.key];
    if (!Number.isFinite(x) || x < i.min || x > i.max) {
      return `${i.label} must be between ${i.min?.toLocaleString()} and ${i.max?.toLocaleString()}`;
    }
  }
  return null;
}

/** Level payment for a loan. */
export function pmt(principal: number, annualRatePct: number, months: number): number {
  if (annualRatePct === 0) return principal / months;
  const r = annualRatePct / 1200;
  return (principal * r) / (1 - Math.pow(1 + r, -months));
}

/** Future value of end-of-month deposits plus a lump sum, compounded monthly. */
export function fv(monthly: number, annualRatePct: number, months: number, lump = 0): number {
  if (annualRatePct === 0) return monthly * months + lump;
  const r = annualRatePct / 1200;
  const g = Math.pow(1 + r, months);
  return (monthly * (g - 1)) / r + lump * g;
}

/** Monthly deposit needed to reach target, never below 0. */
export function monthlyFor(target: number, annualRatePct: number, months: number, lump = 0): number {
  const need = target - fv(0, annualRatePct, months, lump);
  if (need <= 0) return 0;
  return need / (fv(1, annualRatePct, months) || 1);
}
