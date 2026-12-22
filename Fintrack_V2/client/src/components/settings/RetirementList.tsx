'use client';
import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useAddRetirementAccount, useRemoveRetirementAccount, useRetirementAccounts } from '@/hooks/useTaxProfile';
import { useProfile, useSaveProfile } from '@/hooks/useProfile';

const TYPES = ['EPF', 'PPF', 'NPS', 'OTHER'];

export function RetirementList() {
  const accounts = useRetirementAccounts();
  const add = useAddRetirementAccount();
  const remove = useRemoveRetirementAccount();
  const profile = useProfile();
  const saveProfile = useSaveProfile();
  const [type, setType] = useState('EPF');
  const [balance, setBalance] = useState('');
  const [monthly, setMonthly] = useState('');
  const [age, setAge] = useState<string | null>(null);
  const shownAge = age ?? profile.data?.retirementAge?.toString() ?? '';

  return (
    <div style={{ paddingBottom: 18 }}>
      <p className="ft-st-hint" style={{ paddingTop: 18 }}>We ask for this to estimate whether you are saving enough to retire when you plan to. It is an estimate, confirm with your CA.</p>
      <ul style={{ listStyle: 'none', padding: 0, margin: '12px 0' }}>
        {(accounts.data ?? []).map((a) => (
          <li key={a.id} className="ft-st-row">
            <span className="ft-st-text"><span className="ft-st-label">{a.type}</span><span className="ft-st-hint" style={{ display: 'block' }}>Balance {a.balance.toLocaleString()}{a.monthlyContribution ? `, adds ${a.monthlyContribution.toLocaleString()} a month` : ''}</span></span>
            <button type="button" className="ft-tx-btn" aria-label={`Remove ${a.type} account`} onClick={() => remove.mutate(a.id)}><Trash2 size={15} /></button>
          </li>
        ))}
      </ul>
      <form className="ft-tx-form" onSubmit={(e) => { e.preventDefault(); add.mutate({ type, balance: Number(balance), monthlyContribution: monthly ? Number(monthly) : undefined }, { onSuccess: () => { setBalance(''); setMonthly(''); } }); }}>
        <div className="ft-tx-field"><label htmlFor="ra-type">Account</label>
          <select id="ra-type" value={type} onChange={(e) => setType(e.target.value)}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></div>
        <div className="ft-tx-field"><label htmlFor="ra-bal">Balance</label>
          <input id="ra-bal" type="number" inputMode="decimal" min={0} value={balance} onChange={(e) => setBalance(e.target.value)} /></div>
        <div className="ft-tx-field"><label htmlFor="ra-mo">Added each month (optional)</label>
          <input id="ra-mo" type="number" inputMode="decimal" min={0} value={monthly} onChange={(e) => setMonthly(e.target.value)} /></div>
        <button type="submit" className="ft-tx-btn is-primary" disabled={balance === '' || add.isPending}>Add account</button>
      </form>

      <p className="ft-st-label" style={{ paddingTop: 28 }}>Retirement age</p>
      <form className="ft-tx-form" onSubmit={(e) => { e.preventDefault(); saveProfile.mutate({ retirementAge: shownAge ? Number(shownAge) : null }); }}>
        <div className="ft-tx-field"><label htmlFor="ra-age">Age you plan to stop working (40 to 80)</label>
          <input id="ra-age" type="number" inputMode="numeric" min={40} max={80} value={shownAge} onChange={(e) => setAge(e.target.value)} disabled={profile.isPending || profile.isError} /></div>
        <button type="submit" className="ft-tx-btn is-primary" disabled={saveProfile.isPending || profile.isPending || profile.isError}>Save age</button>
      </form>
    </div>
  );
}
