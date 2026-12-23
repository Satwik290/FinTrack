'use client';
import { useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { useDeleteInsurance, useDeleteLiability, usePayPremium, type InsurancePolicy, type Liability, type WealthSummary } from '@/hooks/usewealth';
import { comingUp, loanDue, parseDay, type DueItem } from '@/lib/wealth/comingUp';
import { lifeCover } from '@/lib/wealth/cover';
import { addMonths, extraSteps, loanView, monthsToClear } from '@/lib/wealth/payoff';
import { payoffLine } from '@/lib/wealth/payoffLine';
import { dayMonth, monthYear, useMoney } from './useMoney';

function More({ open, onClick, label, id }: { open: boolean; onClick: () => void; label: string; id: string }) {
  return <button type="button" className="wg-more" aria-expanded={open} aria-controls={id} onClick={onClick}>{label}<ChevronDown size={16} aria-hidden /></button>;
}

function MarkPaid({ id, name }: { id: string; name: string }) {
  const pay = usePayPremium();
  return <button type="button" className="wg-btn is-pale" disabled={pay.isPending} aria-label={`Mark ${name} premium paid`} onClick={() => pay.mutate(id)}>{pay.isPending ? 'Saving…' : 'Mark paid'}</button>;
}

/* ── Life cover ── */
function Policy({ p }: { p: InsurancePolicy }) {
  const m = useMoney();
  const del = useDeleteInsurance();
  return (
    <li>
      <div className="wg-pair"><b>{p.policyName}</b><b>{m(p.sumInsured)}</b></div>
      <div className="wg-pair"><span>{m(p.premiumAmount)} {p.frequency.toLowerCase().replace('_', '-')}</span><span>Due {dayMonth(parseDay(p.nextDueDate) ?? new Date(p.nextDueDate))}</span></div>
      <div className="wg-acts"><MarkPaid id={p.id} name={p.policyName} />
        <button type="button" className="wg-btn is-clear" disabled={del.isPending} onClick={() => window.confirm(`Remove ${p.policyName}?`) && del.mutate(p.id)}>Remove</button></div>
    </li>
  );
}

export function CoverPanel({ s, onAdd }: { s: WealthSummary; onAdd: () => void }) {
  const m = useMoney();
  const [open, setOpen] = useState(false);
  const life = lifeCover(s);
  const policies = (s.insurancePolicies ?? []).filter((p) => p.isActive);
  const need = life?.need ?? 0;
  const line = !life ? '' : need <= 0 ? 'Set a budget to see how much you need' : life.gap > 0 ? `${m(need)} needed` : `Covers the ${m(need)} needed`;
  return (
    <section className="wg-part wg-cover" id="wg-cover">
      <h2>Life cover</h2>
      {life ? (
        <div className="wg-arc">
          <svg viewBox="0 0 280 150" aria-hidden fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round">
            <path d="M10 146A130 130 0 0 1 270 146" opacity=".35" />
            {need > 0 && life.have > 0 && <path d="M10 146A130 130 0 0 1 270 146" pathLength={1} strokeDasharray={`${Math.min(1, life.have / need)} 2`} />}
          </svg>
          <div><strong>{m(life.have)}</strong><span>{line}</span></div>
        </div>
      ) : (
        <><p>Add a life policy to see if your family is covered.</p><button type="button" className="wg-btn is-pale" onClick={onAdd}>Add a life policy</button></>
      )}
      {policies.length > 0 && <More open={open} onClick={() => setOpen(!open)} id="wg-policies" label={policies.length === 1 ? '1 policy' : `${policies.length} policies`} />}
      {open && <ul className="wg-sub" id="wg-policies">{policies.map((p) => <Policy key={p.id} p={p} />)}</ul>}
    </section>
  );
}

/* ── Loans ── */
function Loan({ l, today }: { l: Liability; today: Date }) {
  const m = useMoney();
  const del = useDeleteLiability();
  const [extra, setExtra] = useState(0);
  const v = loanView(l, today);
  const due = loanDue(l, today);
  const steps = v.emi ? extraSteps(v.emi) : [0];
  const fast = v.emi ? monthsToClear(v.balance, l.interestRate, v.emi, extra) : null;
  return (
    <li>
      <div className="wg-pair"><b>{l.loanName}</b><b>{m(v.balance)}</b></div>
      <div className="wg-pair"><span>{v.emi ? `${m(v.emi)} a month at ${l.interestRate}%` : `${l.interestRate}% interest`}</span><span>{Math.round(Math.max(0, v.done) * 100)}% repaid</span></div>
      {due && <div className="wg-pair"><span>Next due</span><span>{dayMonth(due)}</span></div>}
      {v.base && fast && steps.length > 1 && (
        <label>
          <span className="wg-pair"><span>Pay extra each month</span><b>{m(extra)}</b></span>
          <input type="range" min={0} max={steps.length - 1} value={steps.indexOf(extra)} aria-valuetext={m(extra)} onChange={(e) => setExtra(steps[Number(e.target.value)])} />
          <span aria-live="polite">{extra === 0 ? 'Slide to see what you would save' : `Clear by ${monthYear(addMonths(today, fast.months))}. Saves ${m(v.base.interest - fast.interest)} in interest.`}</span>
        </label>
      )}
      <div className="wg-acts"><button type="button" className="wg-btn is-clear" disabled={del.isPending} onClick={() => window.confirm(`Remove ${l.loanName}?`) && del.mutate(l.id)}>Remove</button></div>
    </li>
  );
}

const W = 300, H = 96;
/** Steps down once a year, with soft corners. */
function stepPath(points: { balance: number }[]): string {
  const top = points[0].balance, w = W / points.length;
  const y = (v: number) => 4 + (1 - v / top) * (H - 8);
  let d = `M0 ${y(top)}`;
  points.slice(1).forEach((p, i) => {
    const x = w * (i + 1), a = y(points[i].balance), b = y(p.balance), r = Math.min(5, w / 2, (b - a) / 2);
    d += `H${x - r}Q${x} ${a} ${x} ${a + r}V${b - r}Q${x} ${b} ${x + r} ${b}`;
  });
  return `${d}H${W}`;
}

export function LoansPanel({ loans, today }: { loans: Liability[]; today: Date }) {
  const m = useMoney();
  const [open, setOpen] = useState(false);
  if (!loans.length) return <section className="wg-part wg-loans" id="wg-loans"><h2>Loans</h2><p>No loans. Everything you own is yours.</p></section>;
  const { points, clears, left } = payoffLine(loans, today);
  const last = points.at(-1);
  const path = points.length > 1 ? stepPath(points) : null;
  return (
    <section className="wg-part wg-loans" id="wg-loans">
      <h2>Loans</h2>
      <div className="wg-mid">{m(loans.reduce((s, l) => s + l.remainingBalanceInCents / 100, 0))}</div>
      {last && <p>{left.length ? 'Loans with a set payment clear' : 'At today’s payments, clear'} by {clears.at(-1)!.on.getFullYear()}</p>}
      {path && last && (
        <>
          <svg className="wg-steps" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden><path d={`${path}V${H}H0Z`} fill="#fff" opacity=".14" /><path d={path} fill="none" stroke="#fff" strokeWidth="2" vectorEffect="non-scaling-stroke" /></svg>
          <div className="wg-ends" aria-hidden><span>Now</span><span>{last.year}</span></div>
        </>
      )}
      <ul className="wg-clears">
        {clears.map((c) => <li className="wg-pair" key={c.id}><span>{c.name} clear</span><span>{monthYear(c.on)}</span></li>)}
        {left.map((c) => <li className="wg-pair" key={c.id}><span>{c.name}</span><span>{c.why === 'no-emi' ? 'No monthly payment set' : 'Payment is below the interest'}</span></li>)}
      </ul>
      <More open={open} onClick={() => setOpen(!open)} id="wg-loanlist" label={loans.length === 1 ? 'Loan details' : `${loans.length} loans`} />
      {open && <ul className="wg-sub" id="wg-loanlist">{loans.map((l) => <Loan key={l.id} l={l} today={today} />)}</ul>}
    </section>
  );
}

/* ── Coming up ── */
const KIND: Record<DueItem['kind'], string> = { emi: 'payment', sip: 'SIP', premium: 'premium' };

export function ComingUp({ s, today }: { s: WealthSummary; today: Date }) {
  const m = useMoney();
  const [open, setOpen] = useState(false);
  const { items, total, nextPremium } = comingUp(s, today);
  const max = Math.max(...items.map((i) => i.amount ?? 0), 1);
  return (
    <section className="wg-part wg-due">
      <h2>Coming up</h2>
      <div className="wg-pill">
        <button type="button" className="wg-pillrow" aria-expanded={open} disabled={!items.length} onClick={() => setOpen(!open)}>
          <span><small>Next 30 days</small><strong>{m(total)}</strong><small>{items.length === 0 ? 'Nothing due' : items.length === 1 ? '1 payment' : `${items.length} payments`}</small></span>
          <span className="wg-minis" aria-hidden>{items.slice(0, 6).map((i) => <i key={i.kind + i.id} style={{ height: `${Math.max(12, ((i.amount ?? 0) / max) * 100)}%` }} />)}</span>
        </button>
        {open && items.length > 0 && <ul>{items.map((i) => <li key={i.kind + i.id}><span>{i.overdue ? `Was due ${dayMonth(i.date)}` : dayMonth(i.date)}</span><span>{i.name} {KIND[i.kind]}</span><b>{i.amount === null ? 'Amount not set' : m(i.amount)}</b></li>)}</ul>}
      </div>
      {nextPremium && (
        <div className="wg-pill wg-pillrow">
          <span><small>{nextPremium.name} premium</small><strong>{m(nextPremium.amount ?? 0)}</strong><small className={nextPremium.overdue ? 'is-late' : undefined}>{nextPremium.overdue ? 'Was due' : 'Due'} {dayMonth(nextPremium.date)}</small></span>
          <MarkPaid id={nextPremium.id} name={nextPremium.name} />
        </div>
      )}
    </section>
  );
}
