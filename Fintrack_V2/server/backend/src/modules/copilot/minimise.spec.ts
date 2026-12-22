import { minimise } from './minimise';

const snap = {
  netWorth: { totalINR: 500000 },
  recentTransactions: [{ merchant: 'Swiggy', amountINR: 450 }],
  budgets: [{ category: 'Food', limitINR: 8000 }],
  investments: {
    mutualFunds: { totalInvestedINR: 1, holdings: [{ schemeName: 'HDFC Flexi', category: 'Equity', pnlPct: 4 }] },
    stocks: { holdings: [{ companyName: 'Infosys', ticker: 'INFY', exchange: 'NSE', pnlPct: 2 }] },
    manualAssets: { totalValueINR: 9, items: [{ name: 'Flat at Baner' }] },
    bestPerformer: { name: 'Infosys', pnlPct: 2 }, worstPerformer: null,
  },
  liabilities: [{ name: 'HDFC Home Loan', category: 'Home', emiINR: 30000 }],
  insurance: { totalCoverageINR: 1, policies: [{ policyName: 'Star Health Plan', provider: 'Star', type: 'health', sumInsuredINR: 1, nextDueDateISO: '2027-01-01' }] },
  goals: [{ name: 'Wedding fund', targetAmountINR: 100 }],
};

describe('minimise', () => {
  it('keeps the numbers and drops every name', () => {
    const out = JSON.stringify(minimise(snap));
    for (const secret of ['Swiggy', 'HDFC', 'Infosys', 'INFY', 'Baner', 'Star', 'Wedding', '2027-01-01']) expect(out).not.toContain(secret);
    for (const kept of ['500000', 'Food', '8000', 'Equity', 'NSE', '30000', 'health', 'Goal 1', '100']) expect(out).toContain(kept);
  });
  it('survives an empty account', () => {
    expect(() => minimise({})).not.toThrow();
  });
});
