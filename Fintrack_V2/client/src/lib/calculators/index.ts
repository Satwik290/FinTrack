import type { Calculator } from './types.ts';
import { loanEmi } from './loan-emi.ts';
import { mortgage } from './mortgage.ts';
import { compoundInterest } from './compound-interest.ts';
import { sip } from './sip.ts';
import { savingsGoal } from './savings-goal.ts';
import { retirement } from './retirement.ts';
import { emergencyFund } from './emergency-fund.ts';
import { debtPayoff } from './debt-payoff.ts';
import { inflation } from './inflation.ts';
import { netWorth } from './net-worth.ts';

export const CALCULATORS: Calculator[] = [
  loanEmi, mortgage, compoundInterest, sip, savingsGoal, retirement, emergencyFund, debtPayoff, inflation, netWorth,
];

export const getCalculator = (slug: string): Calculator | undefined => CALCULATORS.find((c) => c.slug === slug);
