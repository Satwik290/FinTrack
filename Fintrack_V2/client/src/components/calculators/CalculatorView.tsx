'use client';
import { useState, useSyncExternalStore } from 'react';
import dynamic from 'next/dynamic';
import { validate } from '@/lib/calculators/math';
import { CURRENCIES, defaultCurrency } from '@/lib/calculators/currency';
import type { Calculator, Row, Values } from '@/lib/calculators/types';
import { currencySymbol, formatMoney, formatPct, needsCompact } from '@/lib/format';

const ResultChart = dynamic(() => import('./ResultChart'), {
  ssr: false,
  loading: () => <div className="ft-calc-chart" aria-hidden="true" />,
});

interface Props {
  calc: Calculator;
  prefill?: Partial<Values>;
  defaultCurrency?: string;
  onSaveGoal?: (g: { title: string; target: number; deadline: string }) => void;
}

// Server snapshot is undefined so server and first client HTML agree (USD), then the browser locale applies.
const noop = () => () => {};
const browserLocale = () => (typeof navigator === 'undefined' ? undefined : navigator.language);

const trim = (n: number) => String(Math.round(n * 10) / 10);

export default function CalculatorView({ calc, prefill, defaultCurrency: appCurrency, onSaveGoal }: Props) {
  // Prefill keys that are undefined or not finite are ignored, so they never overwrite a default or show the tag.
  // Frozen on mount so the tags and Reset stay consistent with the values after a refetch.
  const [usable] = useState(() => Object.fromEntries(Object.entries(prefill ?? {}).filter(([, v]) => typeof v === 'number' && Number.isFinite(v))) as Values);
  const initial = (): Values => ({ ...Object.fromEntries(calc.inputs.map((i) => [i.key, i.default])), ...usable });
  const [values, setValues] = useState<Values>(initial);
  const [edited, setEdited] = useState<Record<string, true>>({});
  const [picked, setPicked] = useState<string>();
  const locale = useSyncExternalStore(noop, browserLocale, () => undefined);
  const currency = picked ?? appCurrency ?? defaultCurrency(locale);
  // INR keeps its native digit grouping; every other currency uses the neutral one.
  const fmtLocale = currency === 'INR' ? 'en-IN' : 'en-US';

  const message = validate(calc.inputs, values);
  const result = message ? undefined : calc.compute(values);
  const shownMessage = message ?? result?.message;

  const money = (v: number) => formatMoney(v, { currency, locale: fmtLocale, compact: needsCompact(v, { currency, locale: fmtLocale }) });
  const fmt = (r: Row) => {
    switch (r.kind) {
      case 'money': return money(r.value);
      case 'percent': return formatPct(r.value);
      case 'years': return `${trim(r.value)} ${r.value === 1 ? 'year' : 'years'}`;
      case 'months': return `${trim(r.value)} ${r.value === 1 ? 'month' : 'months'}`;
      default: return new Intl.NumberFormat(fmtLocale, { maximumFractionDigits: 2 }).format(r.value);
    }
  };

  const hasPrefill = Object.keys(usable).length > 0;
  const tagged = (k: string) => k in usable && !edited[k];
  const headline = result?.headline;
  const canSave = !!calc.goal && !!onSaveGoal && !!result && !shownMessage;

  return (
    <section className="ft-calc" aria-label={calc.title}>
      {headline && !shownMessage && (
        <div className="ft-calc-sticky" aria-hidden="true">
          <span>{headline.label}</span><strong>{fmt(headline)}</strong>
        </div>
      )}
      <div className="ft-calc-grid">
        <form className="ft-card ft-calc-inputs" onSubmit={(e) => e.preventDefault()} noValidate>
          <div className="ft-calc-field">
            <label htmlFor={`${calc.slug}-currency`}>Currency</label>
            <select id={`${calc.slug}-currency`} value={currency} onChange={(e) => setPicked(e.target.value)}>
              {[...new Set([currency, ...CURRENCIES])].map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          {calc.inputs.map((i) => {
            const id = `${calc.slug}-${i.key}`;
            const v = values[i.key];
            return (
              <div className="ft-calc-field" key={i.key}>
                <label htmlFor={id}>
                  {i.label}
                  {tagged(i.key) && <span className="ft-calc-tag">from your data</span>}
                </label>
                <div className="ft-calc-control">
                  {i.kind === 'money' && <span className="ft-calc-unit" aria-hidden="true">{currencySymbol({ currency, locale: fmtLocale })}</span>}
                  <input id={id} type="number" inputMode="decimal" value={Number.isNaN(v) ? '' : v}
                    min={i.min} max={i.max} step={i.step ?? 'any'} aria-describedby={i.help ? `${id}-help` : undefined}
                    onChange={(e) => {
                      setValues({ ...values, [i.key]: e.target.value === '' ? NaN : Number(e.target.value) });
                      setEdited({ ...edited, [i.key]: true });
                    }} />
                  {i.kind === 'percent' && <span className="ft-calc-unit" aria-hidden="true">%</span>}
                  {i.kind === 'years' && <span className="ft-calc-unit" aria-hidden="true">years</span>}
                  {i.kind === 'months' && <span className="ft-calc-unit" aria-hidden="true">months</span>}
                </div>
                {i.help && <small id={`${id}-help`}>{i.help}</small>}
              </div>
            );
          })}
          {hasPrefill && (
            <button type="button" className="ft-calc-btn" onClick={() => { setValues(initial()); setEdited({}); }}>
              Reset to my data
            </button>
          )}
        </form>

        <div className="ft-card ft-calc-results" aria-live="polite">
          {shownMessage ? (
            <p className="ft-calc-message">{shownMessage}</p>
          ) : result && (
            <>
              {headline && (
                <div className="ft-calc-headline">
                  <span>{headline.label}</span>
                  <strong>{fmt(headline)}</strong>
                </div>
              )}
              <dl className="ft-calc-rows">
                {result.rows.map((r) => (
                  <div key={r.label}><dt>{r.label}</dt><dd>{fmt(r)}</dd></div>
                ))}
              </dl>
              {result.series && result.seriesKeys && (
                <ResultChart series={result.series} keys={result.seriesKeys} currency={currency} locale={fmtLocale} />
              )}
              {canSave && (
                <button type="button" className="ft-calc-btn is-primary" onClick={() => onSaveGoal!(calc.goal!(values, result))}>
                  Save as goal
                </button>
              )}
            </>
          )}
          <p className="ft-calc-disclaimer">Estimates only, not financial advice.</p>
        </div>
      </div>
    </section>
  );
}
