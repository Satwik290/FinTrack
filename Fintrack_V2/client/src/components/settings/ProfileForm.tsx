'use client';
import { useState } from 'react';
import { useProfile, useSaveProfile } from '@/hooks/useProfile';
import { profileCompleteness } from '@/lib/health/profileView';
import type { Profile } from '@/lib/health/types';

type Draft = { birthYear: string; riskProfile: string; incomeType: string; dependents: string; noLoans: boolean; noInsurance: boolean };
const blank: Draft = { birthYear: '', riskProfile: '', incomeType: '', dependents: '', noLoans: false, noInsurance: false };

const toDraft = (p: Profile | null): Draft =>
  p ? { birthYear: p.birthYear?.toString() ?? '', riskProfile: p.riskProfile ?? '', incomeType: p.incomeType ?? '', dependents: p.dependents?.toString() ?? '', noLoans: p.confirmedNoLoans, noInsurance: p.confirmedNoInsurance } : blank;

export function ProfileForm() {
  const { data: profile, isPending, isError, refetch } = useProfile();
  if (isError) {
    return (
      <div style={{ padding: '18px 0' }}>
        <p className="ft-st-hint">Could not load your profile, so I will not show an empty form that could overwrite it.</p>
        <button type="button" className="ft-tx-btn" onClick={() => refetch()}>Try again</button>
      </div>
    );
  }
  if (isPending) return <p className="ft-st-hint" style={{ padding: '18px 0' }}>Loading your profile…</p>;
  return <Fields profile={profile ?? null} />;
}

function Fields({ profile }: { profile: Profile | null }) {
  const save = useSaveProfile();
  const [d, setD] = useState<Draft>(() => toDraft(profile));
  const set = (k: keyof Draft) => (v: string | boolean) => setD((p) => ({ ...p, [k]: v }));
  const c = profileCompleteness(profile);

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate({
          birthYear: d.birthYear ? Number(d.birthYear) : null,
          riskProfile: (d.riskProfile || null) as Profile['riskProfile'],
          incomeType: (d.incomeType || null) as Profile['incomeType'],
          dependents: d.dependents === '' ? null : Number(d.dependents),
          confirmedNoLoans: d.noLoans,
          confirmedNoInsurance: d.noInsurance,
        });
      }}
    >
      <p className="ft-st-label" style={{ paddingTop: 18 }}>Your money profile</p>
      <p className="ft-st-hint">
        Every answer is optional. They let Money Health give advice that fits you ({c.done} of {c.total} answered). Your answers stay private and are never sent to the AI model.
      </p>
      <div className="ft-tx-form" style={{ margin: '16px 0' }}>
        <div className="ft-tx-field">
          <label htmlFor="pf-birth">Birth year</label>
          <input id="pf-birth" type="number" inputMode="numeric" min={1900} max={new Date().getFullYear()} value={d.birthYear} onChange={(e) => set('birthYear')(e.target.value)} />
        </div>
        <div className="ft-tx-field">
          <label htmlFor="pf-dep">People who depend on your income</label>
          <input id="pf-dep" type="number" inputMode="numeric" min={0} max={20} value={d.dependents} onChange={(e) => set('dependents')(e.target.value)} />
        </div>
        <div className="ft-tx-field">
          <label htmlFor="pf-risk">Comfort with market ups and downs</label>
          <select id="pf-risk" value={d.riskProfile} onChange={(e) => set('riskProfile')(e.target.value)}>
            <option value="">Not set</option>
            <option value="conservative">Low: I prefer safety</option>
            <option value="balanced">Medium: some ups and downs are fine</option>
            <option value="growth">High: I can wait out big drops</option>
          </select>
        </div>
        <div className="ft-tx-field">
          <label htmlFor="pf-inc">How you earn</label>
          <select id="pf-inc" value={d.incomeType} onChange={(e) => set('incomeType')(e.target.value)}>
            <option value="">Not set</option>
            <option value="salaried">Salaried</option>
            <option value="self_employed">Self-employed</option>
            <option value="business">Business owner</option>
          </select>
        </div>
      </div>
      <label className="ft-st-row" style={{ cursor: 'pointer' }}>
        <span className="ft-st-text"><span className="ft-st-label">I have no loans</span><span className="ft-st-hint" style={{ display: 'block' }}>Lets the Debt check say so instead of waiting for data.</span></span>
        <input type="checkbox" checked={d.noLoans} onChange={(e) => set('noLoans')(e.target.checked)} style={{ width: 24, height: 24 }} />
      </label>
      <label className="ft-st-row" style={{ cursor: 'pointer' }}>
        <span className="ft-st-text"><span className="ft-st-label">I have no insurance</span><span className="ft-st-hint" style={{ display: 'block' }}>Lets the Insurance check give calm advice on where to start.</span></span>
        <input type="checkbox" checked={d.noInsurance} onChange={(e) => set('noInsurance')(e.target.checked)} style={{ width: 24, height: 24 }} />
      </label>
      <div className="ft-tx-actions" style={{ padding: '8px 0 18px' }}>
        <button type="submit" className="ft-tx-btn is-primary" disabled={save.isPending}>{save.isPending ? 'Saving…' : 'Save profile'}</button>
      </div>
    </form>
  );
}
