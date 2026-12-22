export type Bucket = 'need' | 'want' | 'saving' | 'unsorted';

// Data, not logic. Starts from the transaction form's categories; extend as categories grow.
const BUCKETS: Record<Exclude<Bucket, 'unsorted'>, string[]> = {
  need: ['food', 'groceries', 'transport', 'bills', 'utilities', 'health', 'healthcare', 'rent', 'insurance', 'emi', 'education', 'fuel'],
  want: ['shopping', 'entertainment', 'travel', 'dining', 'streaming', 'subscriptions', 'hobbies'],
  saving: ['investment', 'investments', 'savings', 'sip'],
};
const PASSIVE = ['dividend', 'rent', 'interest'];

const norm = (c: string) => c.trim().toLowerCase();

export const bucketOf = (category: string): Bucket => {
  const c = norm(category);
  for (const [b, list] of Object.entries(BUCKETS)) if (list.includes(c)) return b as Bucket;
  return 'unsorted';
};

export const isPassiveCategory = (category: string): boolean => PASSIVE.includes(norm(category));
