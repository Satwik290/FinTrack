'use client';
import { useState } from 'react';
import { useTaxProfile, useSaveTaxProfile } from '@/hooks/useTaxProfile';
import type { TaxProfile } from '@/lib/health/types';

const SECTIONS: [string, string][] = [['80C', 'Section 80C (PF, PPF, ELSS, life cover)'], ['80D', 'Section 80D (health insurance)'], ['80CCD(1B)', 'Extra NPS (80CCD 1B)'], ['24(b)', 'Home loan interest']];

/** Indian financial year starts 1 April. */
const currentFy = (d = new Date()) => {
  const y = d.getMonth() >= 3 ? d.getFullYear() : d.getFullYear() - 1;
  return `${y}-${String((y + 1) % 100).padStart(2, '0')}`;
};

export function TaxProfileForm() {
  const { data, isPending, isError, refetch } = useTaxProfile();
  if (isError) {
    return (
      <div style={{ padding: '18px 0' }}>
        <p className="ft-st-hint">Could not load your tax details, so I will not show an empty form that could overwrite them.</p>
        <button type="button" className="ft-tx-btn" onClick={() => refetch()}>Try again</button>
      </div>
    );
  }
  if (isPending) return <p className="ft-st-hint" style={{ padding: '18px 0' }}>Loading…</p>;
  return <Fields saved={data ?? null} />;
}

function Fields({ saved }: { saved: TaxProfile | null }) {
  const save = useSaveTaxProfile();
  const [regime, setRegime] = useState(saved?.regime ?? '');
  const [gross, setGross] = useState(saved?.grossAnnualIncome?.toString() ?? '');
  const [presumptive, setPresumptive] = useState(saved?.presumptive ?? false);
  const [rate, setRate] = useState(saved?.presumptiveRate?.toString() ?? '');
  const [ded, setDed] = useState<Record<string, string>>(
    Object.fromEntries(SECTIONS.map(([id]) => [id, saved?.deductionsDeclared?.[id]?.toString() ?? ''])),
  );
  return (
    <form
      style={{ paddingBottom: 18 }}
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate({
          regime: (regime || null) as TaxProfile['regime'],
          grossAnnualIncome: gross === '' ? null : Number(gross),
          presumptive,
          presumptiveRate: presumptive && rate !== '' ? Number(rate) : null,
          deductionsDeclared: Object.fromEntries(SECTIONS.filter(([id]) => ded[id] !== '').map(([id]) => [id, Number(ded[id])])),
          financialYear: saved?.financialYear ?? currentFy(),
        });
      }}
    >
      <p className="ft-st-hint" style={{ paddingTop: 18 }}>We ask for this to compare the old and new tax regimes and to remind you of advance-tax dates. We never store PAN or Aadhaar. Figures are estimates, confirm with your CA before filing.</p>
      <div className="ft-tx-form" style={{ marginTop: 12 }}>
        <div className="ft-tx-field">
          <label htmlFor="tx-regime">Regime you use</label>
          <select id="tx-regime" value={regime} onChange={(e) => setRegime(e.target.value)}>
            <option value="">Not sure</option><option value="new">New regime</option><option value="old">Old regime</option>
          </select>
        </div>
        <div className="ft-tx-field">
          <label htmlFor="tx-gross">Yearly gross income</label>
          <input id="tx-gross" type="number" inputMode="decimal" min={0} value={gross} onChange={(e) => setGross(e.target.value)} />
        </div>
        {SECTIONS.map(([id, label]) => (
          <div className="ft-tx-field" key={id}>
            <label htmlFor={`tx-d-${id}`}>{label}, declared this year</label>
            <input id={`tx-d-${id}`} type="number" inputMode="decimal" min={0} value={ded[id]} onChange={(e) => setDed((p) => ({ ...p, [id]: e.target.value }))} />
          </div>
        ))}
        <label className="ft-st-row" style={{ minHeight: 44, gap: 10 }}>
          <input type="checkbox" checked={presumptive} onChange={(e) => setPresumptive(e.target.checked)} style={{ width: 24, height: 24 }} />
          <span className="ft-st-text">I use presumptive taxation (business or profession)</span>
        </label>
        {presumptive && (
          <div className="ft-tx-field">
            <label htmlFor="tx-rate">Presumptive rate (% of income)</label>
            <input id="tx-rate" type="number" inputMode="decimal" min={0} max={100} value={rate} onChange={(e) => setRate(e.target.value)} />
          </div>
        )}
        <button type="submit" className="ft-tx-btn is-primary" disabled={save.isPending}>Save tax details</button>
      </div>
    </form>
  );
}
