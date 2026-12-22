// Keyword / merchant -> category. Add rows here to teach the copilot a new phrase; no code change needed.
// Values are canonical names; the parser swaps in the user's own spelling when they already have the category.
export const EXPENSE_WORDS: Record<string, string[]> = {
  Food: ['swiggy', 'zomato', 'dinner', 'lunch', 'breakfast', 'coffee', 'restaurant', 'groceries', 'grocery', 'pizza', 'burger', 'mcdonalds', 'starbucks', 'dominos', 'cafe', 'snacks', 'food', 'bigbasket', 'blinkit', 'zepto', 'doordash', 'ubereats'],
  Transport: ['uber', 'ola', 'rapido', 'lyft', 'taxi', 'cab', 'fuel', 'petrol', 'diesel', 'gas station', 'metro', 'bus', 'train', 'flight', 'auto', 'parking', 'toll'],
  Shopping: ['amazon', 'flipkart', 'myntra', 'ebay', 'shopping', 'clothes', 'shoes', 'ikea', 'walmart'],
  Entertainment: ['netflix', 'spotify', 'hotstar', 'prime video', 'disney', 'movie', 'movies', 'cinema', 'concert', 'games', 'steam'],
  Healthcare: ['doctor', 'pharmacy', 'medicine', 'medicines', 'hospital', 'medical', 'dentist', 'clinic'],
  Utilities: ['electricity', 'water bill', 'internet', 'wifi', 'broadband', 'bill', 'recharge', 'rent', 'phone bill', 'mobile'],
};

export const INCOME_WORDS: Record<string, string[]> = {
  Salary: ['salary', 'paycheck', 'paycheque', 'payroll'],
  Freelance: ['freelance', 'freelancing', 'client payment'],
  Bonus: ['bonus'],
  Interest: ['interest', 'dividend', 'dividends'],
  Refund: ['refund', 'cashback'],
};

export const DEFAULT_CATEGORIES = ['Food', 'Transport', 'Shopping', 'Entertainment', 'Healthcare', 'Utilities', 'Other'];

export function lookupCategory(text: string, table: Record<string, string[]>): string | undefined {
  for (const [cat, words] of Object.entries(table)) {
    if (words.some((w) => new RegExp(`(^|[^a-z])${w}([^a-z]|$)`).test(text))) return cat;
  }
  return undefined;
}
