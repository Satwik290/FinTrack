'use client';
import { useState } from 'react';
import { useDashboardStore } from '@/hooks/useDashboard';
import { formatMoney } from '@/lib/format';
import { addMonths, extraSteps, loanView, monthsToClear } from '@/lib/wealth/payoff';
import { useDeleteLiability, type Liability } from '@/hooks/usewealth';

const monYr = (d: Date) => d.toLocaleDateString(undefined, { month: 'short', year: 'numeric' });

export function DebtDesk({ liabilities }: { liabilities: Liability[] }) {
  const { isMasked } = useDashboardStore();
  const m = (n: number) => formatMoney(n, { masked: isMasked });
  const [extra, setExtra] = useState(0);
  const del = useDeleteLiability();
  const remove = (l: Liability) => window.confirm(`Remove ${l.loanName}?`) && del.mutate(l.id);
  const sorted = [...liabilities].sort((a, b) => b.remainingBalanceInCents - a.remainingBalanceInCents);
  const loan = sorted[0];
  if (!loan) return <section className="wp-col" id="wp-debt"><h5 className="wp-sec">Debt desk</h5><p className="wp-p">No loans. Nice.</p></section>;
  const today = new Date();
  const v = loanView(loan, today);
  const steps = v.emi ? extraSteps(v.emi) : [];
  const fast = v.emi && v.base ? monthsToClear(v.balance, loan.interestRate, v.emi, extra) : null;
  const due = sorted.filter((l) => l.dueDate);
  return (
    <section className="wp-col" id="wp-debt">
      <h5 className="wp-sec">Debt desk <small>{loan.loanName}</small></h5>
      <div className="wp-loanbig">{m(v.balance)}</div>
      <div className="wp-p">left to clear · {Math.round(v.done * 100)}% repaid</div>
      <div className="wp-road" role="img" aria-label={`${Math.round(v.done * 100)} percent repaid`}>
        <i className="wp-hatch-1" style={{ width: `${v.done * 100}%` }} />
        <span className="car" style={{ left: `${v.done * 100}%` }} aria-hidden>🚗</span>
        <span className="flag" aria-hidden>🏁</span>
      </div>
      <div className="wp-p" style={{ display: 'flex', justifyContent: 'space-between' }}>
        <span>Taken {monYr(new Date(loan.createdAt))} · {m(v.principal)}</span>
        {v.freeOn && <span>Free {monYr(fast ? addMonths(today, fast.months) : v.freeOn)}</span>}
      </div>
      {v.emi === null && <p className="wp-p">No fixed EMI</p>}
      {v.emi !== null && !v.base && <p className="wp-p">At this EMI the loan doesn&rsquo;t shrink</p>}
      {v.emi !== null && v.base && (
        <>
          <label className="wp-field" htmlFor="wp-extra">Extra each month: <b className="wp-mono">{m(extra)}</b>
            <input id="wp-extra" className="wp-range" type="range" min={0} max={steps.length - 1} step={1} value={Math.max(0, steps.indexOf(extra))}
              onChange={(e) => setExtra(steps[Number(e.target.value)])} />
          </label>
          <p className="wp-p" aria-live="polite">
            {extra === 0 || !fast ? 'Your current plan' : `Saves ${m(v.base.interest - fast.interest)} in interest, ${v.base.months - fast.months} months sooner`}
          </p>
        </>
      )}
      <button type="button" className="wp-link" onClick={() => remove(loan)}>Remove {loan.loanName}</button>
      {sorted.length > 1 && (
        <div style={{ marginTop: 10 }}>
          {sorted.slice(1).map((l) => <div className="wp-row" key={l.id}><span>{l.loanName} <button type="button" className="wp-link" onClick={() => remove(l)}>Remove</button></span><b className="wp-mono">{m(l.remainingBalanceInCents / 100)}</b></div>)}
        </div>
      )}
      {due.length > 0 && (
        <div style={{ marginTop: 10 }}>
          <div className="wp-p"><b>Next up</b></div>
          {due.map((l) => <div className="wp-row" key={l.id}><span>{l.loanName}</span><span>{new Date(l.dueDate!).toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</span></div>)}
        </div>
      )}
    </section>
  );
}
