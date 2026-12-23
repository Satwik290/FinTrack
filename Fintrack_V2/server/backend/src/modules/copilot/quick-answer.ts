/** Plain number questions, answered from the user's own figures without a model. */
export interface QuickFacts {
  netWorth: { totalINR: number; totalAssetsINR: number; totalLiabilitiesINR: number };
  thisMonthCashflow: { expenseINR: number };
  lastMonthCashflow: { expenseINR: number };
}

const money = (n: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(n);

export function quickAnswer(question: string, s: () => Promise<QuickFacts>): Promise<string> | null {
  if (/net ?worth/i.test(question) && !/snapshot|document|where/i.test(question))
    return s().then(({ netWorth: n }) =>
      `Your net worth is ${money(n.totalINR)}: ${money(n.totalAssetsINR)} in assets minus ${money(n.totalLiabilitiesINR)} in loans.`);
  if (/how much.*\b(spent|spend|spending)\b|\bmy (spending|expenses)\b.*month/i.test(question)) {
    const last = /last month/i.test(question);
    return s().then((f) =>
      `You spent ${money((last ? f.lastMonthCashflow : f.thisMonthCashflow).expenseINR)} ${last ? 'last' : 'this'} month.`);
  }
  return null;
}
