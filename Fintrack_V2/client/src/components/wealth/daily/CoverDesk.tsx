'use client';
import { useState } from 'react';
import { useDashboardStore } from '@/hooks/useDashboard';
import { useDeleteInsurance, usePayPremium, type WealthSummary } from '@/hooks/usewealth';
import { formatMoney } from '@/lib/format';
import { lifeCover } from '@/lib/wealth/cover';

export function CoverDesk({ s, onAdd }: { s: WealthSummary; onAdd?: () => void }) {
  const { isMasked } = useDashboardStore();
  const m = (n: number) => formatMoney(n, { masked: isMasked });
  const [nowMs] = useState(() => Date.now());
  const pay = usePayPremium(), del = useDeleteInsurance();
  const life = lifeCover(s);
  const policies = (s.insurancePolicies ?? []).filter((p) => p.isActive);
  const scale = life ? Math.max(life.need, life.have, 1) : 1;
  return (
    <section className="wp-col" id="wp-cover">
      <h5 className="wp-sec">Cover <small>{policies.length}</small></h5>
      {life && life.need <= 0 ? (
        <p className="wp-p">Life cover {m(life.have)}.</p>
      ) : life ? (
        <>
          <div className="wp-have" role="img" aria-label={isMasked ? 'Life cover compared with need' : `Life cover ${m(life.have)} of ${m(life.need)} needed`}>
            <i className="wp-hatch-1" style={{ width: `${(life.have / scale) * 100}%` }} />
            <s style={{ left: `${(life.need / scale) * 100}%` }} />
          </div>
          <p className="wp-p">{life.gap > 0 ? `Life cover ${m(life.have)}. About ${m(life.need)} would protect your family: a gap of ${m(life.gap)}.` : `Life cover ${m(life.have)} meets the ${m(life.need)} your family needs.`}</p>
        </>
      ) : (
        <p className="wp-p">{onAdd ? <button type="button" className="wp-link" onClick={onAdd}>Add a life policy to check your family&rsquo;s cover</button> : 'Add a life policy to check your family’s cover'}</p>
      )}
      {policies.map((p) => {
        const dueIn = (new Date(p.nextDueDate).getTime() - nowMs) / 864e5;
        const d = new Date(p.nextDueDate);
        return (
          <div key={p.id} className={`wp-stub${dueIn <= 30 ? ' is-due' : ''}`}>
            <div>
              <b>{p.policyName}</b>
              <span className="wp-mono">{m(p.sumInsured)} cover · {m(p.premiumAmount)} {p.frequency.toLowerCase()}</span>
              <div style={{ display: 'flex', gap: 14 }}>
                <button type="button" className="wp-link" onClick={() => pay.mutate(p.id)}>Mark paid</button>
                <button type="button" className="wp-link" onClick={() => window.confirm(`Remove ${p.policyName}?`) && del.mutate(p.id)}>Remove</button>
              </div>
            </div>
            <div className="tear"><span><strong>{d.getDate()}</strong>{d.toLocaleDateString(undefined, { month: 'short' })}</span></div>
          </div>
        );
      })}
    </section>
  );
}
