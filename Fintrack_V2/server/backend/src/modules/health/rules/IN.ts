import type { Rules } from '../health.types';

// Common rules of thumb. Team Evatril or a CA should review these values.
export const IN: Rules = {
  region: 'IN',
  emergencyMonthsTarget: 6,
  emergencyMonthsMin: 3,
  savingsRateTarget: 0.2,
  savingsRateMin: 0.1,
  emiToIncomeLimit: 0.4,
  emiToIncomeWatch: 0.3,
  highInterestRate: 12,
  concentrationLimit: 0.25,
  termCoverMultiple: 10,
  minCompletedMonths: 2,
  shortGoalMonths: 24,
  leakGrowth: 0.3,
  dueSoonDays: 30,
  scoreRange: { min: 300, max: 900 },
};
