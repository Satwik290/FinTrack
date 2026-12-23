import { hashSeed } from './seed.ts';

export type Tint = [bg: string, fg: string];

const TABLE: [RegExp, Tint][] = [
  [/food|grocer|dining|restaurant/i, ['#DCE5FF', '#1E4FB8']],
  [/transport|travel|fuel|cab|commute/i, ['#D3F3EC', '#0B6B5C']],
  [/shop/i, ['#FFE6D6', '#9E4418']],
  [/bill|utilit|rent/i, ['#F3E3F7', '#7B3A8C']],
  [/entertain|movie|fun|subscri/i, ['#FFF0C2', '#7a6420']],
  [/salary|income|freelance|refund|interest|dividend/i, ['#E3F7EA', '#0E6B3A']],
  [/health|pharma|medic|doctor|clinic/i, ['#FFE4EC', '#9C2350']],
];

export const OTHER_TINT: Tint = ['#ECE8E1', '#55534F'];
export const PALETTE: Tint[] = [...TABLE.map(([, t]) => t), ['#E0F2FE', '#075985']];

export const CATEGORY_OPTIONS = ['Food', 'Transport', 'Travel', 'Shopping', 'Bills', 'Health', 'Entertainment', 'Salary', 'Investment', 'Advance tax', 'Other'];
export const EXPENSE_CATEGORIES = ['Food', 'Transport', 'Travel', 'Shopping', 'Bills', 'Health', 'Entertainment', 'Investment', 'Advance tax', 'Other'];
export const INCOME_CATEGORIES = ['Salary', 'Freelance', 'Business', 'Interest', 'Investment', 'Rent', 'Bonus', 'Refund', 'Gift', 'Other'];

/** One fixed tint per category name, the same on every page and range. */
export function tintFor(category: string): Tint {
  if (category.trim().toLowerCase() === 'other') return OTHER_TINT;
  const hit = TABLE.find(([re]) => re.test(category));
  return hit ? hit[1] : PALETTE[hashSeed(category) % PALETTE.length];
}
