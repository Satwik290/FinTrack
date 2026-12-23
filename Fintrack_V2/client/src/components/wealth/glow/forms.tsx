'use client';
import { useState, type ReactNode } from 'react';
import { currencySymbol } from '@/lib/format';
import {
  useAddAsset, useAddInsurance, useAddLiability, useAddMFLumpsum, useAddMFSip, useAddStock, useMFSearch, useStockSearch,
} from '@/hooks/usewealth';

const today = () => new Date().toISOString().split('T')[0];
const LOAN_CATEGORIES = ['Home Loan', 'Car Loan', 'Personal Loan', 'Education Loan', 'Credit Card', 'Other'];
const POLICY_TYPES: [string, string][] = [['TERM_LIFE', 'Term Life'], ['HEALTH', 'Health'], ['MOTOR', 'Motor'], ['HOME', 'Home']];
const cur = () => `(${currencySymbol()})`;

function Field({ label, value, onChange, type = 'text', placeholder = '' }: { label: string; value: string; onChange: (v: string) => void; type?: string; placeholder?: string }) {
  return (
    <label className="wg-field">{label}
      <input type={type} placeholder={placeholder} value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  );
}

function Pick({ label, value, onChange, options }: { label: string; value: string; onChange: (v: string) => void; options: (string | [string, string])[] }) {
  return (
    <label className="wg-field">{label}
      <select value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => { const [v, l] = Array.isArray(o) ? o : [o, o]; return <option key={v} value={v}>{l}</option>; })}
      </select>
    </label>
  );
}

function Find({ label, query, setQuery, results, onSelect, chosen }: { label: string; query: string; setQuery: (v: string) => void; results: { key: string; primary: string; secondary: string }[]; onSelect: (r: { key: string; primary: string; secondary: string }) => void; chosen: boolean }) {
  return (
    <div>
      <Field label={label} value={query} onChange={setQuery} placeholder="Type to search…" />
      {!chosen && results.length > 0 && (
        <ul style={{ listStyle: 'none', margin: '-6px 0 10px', padding: 0, border: '1px solid var(--wg-line)', borderRadius: 12, maxHeight: 156, overflowY: 'auto' }}>
          {results.map((r) => (
            <li key={r.key}><button type="button" onClick={() => onSelect(r)} style={{ display: 'block', width: '100%', textAlign: 'left', background: 'none', border: 0, padding: '10px 14px', minHeight: 44, font: 'inherit', fontSize: 14, color: 'inherit', cursor: 'pointer' }}>
              <b>{r.primary}</b> <small style={{ color: 'var(--wg-muted)' }}>{r.secondary}</small>
            </button></li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Actions({ onCancel, onSubmit, disabled, loading, label }: { onCancel: () => void; onSubmit: () => void; disabled: boolean; loading: boolean; label: string }) {
  return (
    <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
      <button type="button" className="wg-btn is-quiet" style={{ flex: 1 }} onClick={onCancel}>Cancel</button>
      <button type="button" className="wg-btn is-solid" style={{ flex: 2 }} onClick={onSubmit} disabled={disabled || loading}>{loading ? 'Saving…' : label}</button>
    </div>
  );
}

const Grid = ({ children }: { children: ReactNode }) => <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0 14px' }}>{children}</div>;
type FormProps = { onDone: () => void };

export function StockForm({ onDone }: FormProps) {
  const [exchange, setExchange] = useState<'NSE' | 'US' | 'CRYPTO'>('NSE');
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<{ ticker: string; name: string } | null>(null);
  const [qty, setQty] = useState('');
  const [price, setPrice] = useState('');
  const { data: results = [] } = useStockSearch(q, exchange);
  const add = useAddStock();
  return (
    <>
      <Pick label="Market" value={exchange} onChange={(v) => { setExchange(v as typeof exchange); setQ(''); setSel(null); }} options={[['NSE', 'NSE'], ['US', 'US stocks'], ['CRYPTO', 'Crypto']]} />
      <Find label="Search" query={q} setQuery={(v) => { setQ(v); setSel(null); }} chosen={!!sel}
        results={(results ?? []).filter(Boolean).map((r: { ticker?: string; symbol?: string; name?: string; companyName?: string }) => ({ key: r.ticker ?? r.symbol ?? '', primary: r.ticker ?? r.symbol ?? '', secondary: r.name ?? r.companyName ?? '' }))}
        onSelect={(r) => { setSel({ ticker: r.key, name: r.secondary || r.key }); setQ(r.secondary || r.key); }} />
      <Grid>
        <Field label="Quantity" value={qty} onChange={setQty} type="number" placeholder="10" />
        <Field label={`Avg buy price ${cur()}`} value={price} onChange={setPrice} type="number" placeholder="1500.00" />
      </Grid>
      <Actions onCancel={onDone} loading={add.isPending} label="Add stock"
        disabled={!sel || !qty || !price || isNaN(parseFloat(qty)) || isNaN(parseFloat(price))}
        onSubmit={() => sel && add.mutate({ ticker: sel.ticker, exchange, companyName: sel.name, quantity: parseFloat(qty), avgBuyPrice: parseFloat(price) }, { onSuccess: onDone })} />
    </>
  );
}

export function FundForm({ sip, onDone }: FormProps & { sip: boolean }) {
  const [q, setQ] = useState('');
  const [sel, setSel] = useState<{ schemeCode: string; schemeName: string } | null>(null);
  const [f, setF] = useState({ units: '', avgNAV: '', investedAt: today(), sipAmount: '', sipDay: '5', sipStartDate: today() });
  const { data: results = [] } = useMFSearch(q);
  const lump = useAddMFLumpsum(), sipAdd = useAddMFSip();
  const set = (k: string) => (v: string) => setF((p) => ({ ...p, [k]: v }));
  return (
    <>
      <Find label="Search scheme" query={q} setQuery={(v) => { setQ(v); setSel(null); }} chosen={!!sel}
        results={(results || []).filter(Boolean).map((r) => ({ key: r.schemeCode, primary: r.schemeName, secondary: `#${r.schemeCode}` }))}
        onSelect={(r) => { setSel({ schemeCode: r.key, schemeName: r.primary }); setQ(r.primary); }} />
      {sip ? (
        <Grid>
          <Field label={`Monthly SIP ${cur()}`} value={f.sipAmount} onChange={set('sipAmount')} type="number" placeholder="5000" />
          <Field label="SIP day (1-28)" value={f.sipDay} onChange={set('sipDay')} type="number" placeholder="5" />
          <Field label="Start date" value={f.sipStartDate} onChange={set('sipStartDate')} type="date" />
        </Grid>
      ) : (
        <Grid>
          <Field label="Units" value={f.units} onChange={set('units')} type="number" placeholder="100.000" />
          <Field label={`Avg NAV ${cur()}`} value={f.avgNAV} onChange={set('avgNAV')} type="number" placeholder="45.50" />
          <Field label="Investment date" value={f.investedAt} onChange={set('investedAt')} type="date" />
        </Grid>
      )}
      <Actions onCancel={onDone} loading={lump.isPending || sipAdd.isPending} label={sip ? 'Add SIP' : 'Add holding'}
        disabled={!sel || (sip ? !f.sipAmount : !f.units || !f.avgNAV)}
        onSubmit={() => {
          if (!sel) return;
          if (sip) sipAdd.mutate({ schemeCode: sel.schemeCode, schemeName: sel.schemeName, sipAmount: parseFloat(f.sipAmount), sipDay: parseInt(f.sipDay), sipStartDate: f.sipStartDate }, { onSuccess: onDone });
          else lump.mutate({ schemeCode: sel.schemeCode, schemeName: sel.schemeName, units: parseFloat(f.units), avgNAV: parseFloat(f.avgNAV), investedAt: f.investedAt }, { onSuccess: onDone });
        }} />
    </>
  );
}

export function AssetForm({ onDone }: FormProps) {
  const [f, setF] = useState({ name: '', type: 'Property', currentValue: '', liquid: 'unsure' });
  const add = useAddAsset();
  return (
    <>
      <Field label="Asset name" value={f.name} onChange={(v) => setF((p) => ({ ...p, name: v }))} placeholder="e.g. Apartment" />
      <Pick label="Type" value={f.type} onChange={(v) => setF((p) => ({ ...p, type: v }))} options={['Property', 'Fixed Deposit', 'Gold', 'Vehicle', 'Other']} />
      <Field label={`Current value ${cur()}`} value={f.currentValue} onChange={(v) => setF((p) => ({ ...p, currentValue: v }))} type="number" placeholder="5000000" />
      <Pick label="Can you use this money within a week?" value={f.liquid} onChange={(v) => setF((p) => ({ ...p, liquid: v }))} options={[['unsure', 'Not sure'], ['yes', 'Yes'], ['no', 'No']]} />
      <Actions onCancel={onDone} loading={add.isPending} label="Add asset" disabled={!f.name || !f.currentValue}
        onSubmit={() => add.mutate({ name: f.name, type: f.type, currentValueInCents: Math.round(parseFloat(f.currentValue) * 100), isLiquid: f.liquid === 'unsure' ? undefined : f.liquid === 'yes' }, { onSuccess: onDone })} />
    </>
  );
}

export function LoanForm({ onDone }: FormProps) {
  const [f, setF] = useState({ loanName: '', category: 'Home Loan', totalPrincipal: '', remainingBalance: '', interestRate: '', emi: '', dueDate: '', limit: '' });
  const add = useAddLiability();
  const set = (k: string) => (v: string) => setF((p) => ({ ...p, [k]: v }));
  return (
    <>
      <Field label="Loan name" value={f.loanName} onChange={set('loanName')} placeholder="e.g. Home loan" />
      <Pick label="Category" value={f.category} onChange={set('category')} options={LOAN_CATEGORIES} />
      <Grid>
        <Field label={`Total principal ${cur()}`} value={f.totalPrincipal} onChange={set('totalPrincipal')} type="number" placeholder="2000000" />
        <Field label={`Remaining balance ${cur()}`} value={f.remainingBalance} onChange={set('remainingBalance')} type="number" placeholder="1500000" />
        <Field label="Interest rate (%)" value={f.interestRate} onChange={set('interestRate')} type="number" placeholder="8.5" />
        <Field label={`Monthly EMI ${cur()} (optional)`} value={f.emi} onChange={set('emi')} type="number" placeholder="18000" />
        <Field label="Next EMI due date (optional)" value={f.dueDate} onChange={set('dueDate')} type="date" />
        {f.category === 'Credit Card' && <Field label={`Card limit ${cur()}`} value={f.limit} onChange={set('limit')} type="number" placeholder="200000" />}
      </Grid>
      <Actions onCancel={onDone} loading={add.isPending} label="Add loan" disabled={!f.loanName || !f.totalPrincipal || !f.remainingBalance || !f.interestRate}
        onSubmit={() => add.mutate({
          loanName: f.loanName, category: f.category, totalPrincipalInCents: Math.round(parseFloat(f.totalPrincipal) * 100),
          remainingBalanceInCents: Math.round(parseFloat(f.remainingBalance) * 100), interestRate: parseFloat(f.interestRate),
          emiInCents: f.emi ? Math.round(parseFloat(f.emi) * 100) : undefined, dueDate: f.dueDate || undefined,
          creditLimitInCents: f.category === 'Credit Card' && f.limit ? Math.round(parseFloat(f.limit) * 100) : undefined,
        }, { onSuccess: onDone })} />
    </>
  );
}

export function PolicyForm({ onDone }: FormProps) {
  const [f, setF] = useState({ policyName: '', provider: '', type: 'TERM_LIFE', sumInsured: '', premiumAmount: '', frequency: 'ANNUAL', startDate: today() });
  const add = useAddInsurance();
  const set = (k: string) => (v: string) => setF((p) => ({ ...p, [k]: v }));
  return (
    <>
      <Field label="Policy name" value={f.policyName} onChange={set('policyName')} placeholder="e.g. Term plan" />
      <Grid>
        <Field label="Provider" value={f.provider} onChange={set('provider')} placeholder="e.g. Insurer" />
        <Pick label="Type" value={f.type} onChange={set('type')} options={POLICY_TYPES} />
        <Field label={`Sum insured ${cur()}`} value={f.sumInsured} onChange={set('sumInsured')} type="number" placeholder="10000000" />
        <Pick label="Frequency" value={f.frequency} onChange={set('frequency')} options={[['ANNUAL', 'Annual'], ['SEMI_ANNUAL', 'Semi-annual'], ['QUARTERLY', 'Quarterly'], ['MONTHLY', 'Monthly']]} />
        <Field label={`Premium amount ${cur()}`} value={f.premiumAmount} onChange={set('premiumAmount')} type="number" placeholder="12000" />
        <Field label="Start date" value={f.startDate} onChange={set('startDate')} type="date" />
      </Grid>
      <Actions onCancel={onDone} loading={add.isPending} label="Add policy" disabled={!f.policyName || !f.provider || !f.sumInsured || !f.premiumAmount}
        onSubmit={() => add.mutate({
          policyName: f.policyName, provider: f.provider, type: f.type, frequency: f.frequency,
          sumInsuredInCents: Math.round(parseFloat(f.sumInsured) * 100), premiumInCents: Math.round(parseFloat(f.premiumAmount) * 100), startDate: f.startDate,
        }, { onSuccess: onDone })} />
    </>
  );
}
