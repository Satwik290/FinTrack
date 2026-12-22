import { bucketOf, isPassiveCategory } from './category-buckets';

describe('bucketOf', () => {
  it('Groceries and Rent are need', () => {
    expect(bucketOf('Groceries')).toBe('need');
    expect(bucketOf('Rent')).toBe('need');
  });
  it('Entertainment and Dining are want', () => {
    expect(bucketOf('Entertainment')).toBe('want');
    expect(bucketOf('Dining')).toBe('want');
  });
  it('Investment and Savings are saving', () => {
    expect(bucketOf('Investment')).toBe('saving');
    expect(bucketOf('Savings')).toBe('saving');
  });
  it('unknown category is unsorted', () => {
    expect(bucketOf('Other')).toBe('unsorted');
    expect(bucketOf('zzz')).toBe('unsorted');
  });
  it('ignores case and spaces', () => {
    expect(bucketOf('  groceries ')).toBe('need');
  });
});

describe('isPassiveCategory', () => {
  it('Dividend is passive and Salary is not', () => {
    expect(isPassiveCategory('Dividend')).toBe(true);
    expect(isPassiveCategory('Salary')).toBe(false);
  });
});
