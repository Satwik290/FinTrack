import type { TaxRules } from '../rules/tax/types';

interface Entry { item: string; match: RegExp; treatment: string; dep?: string; note: string }
const CA = ' Confirm with your CA before claiming.';

// Rates come from rules.depreciation, never typed here.
export const EXPENSE_RULES: Entry[] = [
  { item: 'Computer or laptop', match: /laptop|computer|\bpc\b|desktop/, dep: 'computer', treatment: 'Capital item: claimed as depreciation over the years, not all at once.', note: 'Business use only.' + CA },
  { item: 'Vehicle', match: /vehicle|\bcar\b|bike|scooter/, dep: 'vehicle', treatment: 'Capital item: depreciation on the business share of use.', note: 'Keep a log of business use.' + CA },
  { item: 'Furniture', match: /furniture|desk|chair|table|cabinet/, dep: 'furniture', treatment: 'Capital item: depreciation.', note: 'Keep the bill.' + CA },
  { item: 'Software subscription', match: /software|saas|subscription|licen[cs]e|cloud/, treatment: 'Usually a running expense, claimed in the year paid.', note: 'Perpetual licences may be capital.' + CA },
  { item: 'Office rent', match: /rent|co-?working/, treatment: 'Running expense for business premises.', note: 'Keep the rent agreement and receipts.' + CA },
  { item: 'Client meals', match: /meal|lunch|dinner|client food|entertain/, treatment: 'Entertainment is often restricted or disallowed.', note: 'Treatment depends on the purpose.' + CA },
  { item: 'Business travel', match: /travel|flight|train|hotel|cab/, treatment: 'Running expense when wholly for business.', note: 'Keep tickets and the reason for the trip.' + CA },
  { item: 'Phone and internet', match: /phone|mobile|internet|broadband|wifi/, treatment: 'Running expense for the business share of use.', note: 'Split personal and business use.' + CA },
  { item: 'Professional fees', match: /professional|consult|legal|accountant|\bca fee|audit/, treatment: 'Running expense; tax may need to be deducted at source on larger payments.', note: 'Keep the invoice.' + CA },
  { item: 'Insurance premium', match: /insurance|premium/, treatment: 'Business insurance is a running expense; personal cover is not.', note: 'Only business policies.' + CA },
  { item: 'Training', match: /training|course|workshop|certification/, treatment: 'Running expense when it supports the current business.', note: 'Keep the receipt.' + CA },
  { item: 'Office supplies', match: /stationery|supplies|printer paper|toner/, treatment: 'Running expense.', note: 'Keep bills.' + CA },
  { item: 'Advertising', match: /advert|marketing|promotion|ads\b/, treatment: 'Running expense.', note: 'Keep invoices.' + CA },
  { item: 'Interest on business loan', match: /loan interest|business loan|interest on loan/, treatment: 'Interest is a running expense; principal is not.', note: 'Only the interest part.' + CA },
  { item: 'Repairs', match: /repair|maintenance|servicing/, treatment: 'Running expense for upkeep, not for improvement.', note: 'Keep bills.' + CA },
];

export function expenseRule(query: string, rules: TaxRules): { item: string; treatment: string; rate: number | null; note: string } | null {
  const q = (query || '').toLowerCase();
  const e = EXPENSE_RULES.find((x) => x.match.test(q));
  if (!e) return null;
  return { item: e.item, treatment: e.treatment, rate: e.dep ? rules.depreciation[e.dep] ?? null : null, note: e.note };
}
