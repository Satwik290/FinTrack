'use client';
import { useRouter } from 'next/navigation';
import { useHealth } from '@/hooks/useHealth';
import { useInsights, type InsightAlert } from '@/hooks/useDashboard';
import { useDockStore } from '@/store/useDockStore';
import { coverageLabel, isEmpty } from '@/lib/health/view';
import type { NextAction } from '@/lib/health/types';
import { ScoreRing } from '@/components/health/ScoreRing';
import { PillarCard } from '@/components/health/PillarCard';

const SEVERITY: Record<InsightAlert['severity'], { color: string; bg: string }> = {
  info: { color: 'var(--info-text)', bg: 'var(--info-bg)' },
  success: { color: 'var(--success-text)', bg: 'var(--success-bg)' },
  warning: { color: 'var(--warning-text)', bg: 'var(--warning-bg)' },
  danger: { color: 'var(--danger-text)', bg: 'var(--danger-bg)' },
};

export default function InsightsPage() {
  const router = useRouter();
  const setPanel = useDockStore((s) => s.setPanel);
  const setPrefill = useDockStore((s) => s.setCopilotPrefill);
  const { data: report, isLoading, isError } = useHealth();
  const { data: alerts } = useInsights();

  const go = (n: NextAction) => {
    if (n.kind === 'open') return router.push(n.target);
    setPrefill(n.target);
    setPanel('copilot');
  };

  return (
    <>
      <style>{`
        .hp-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 14px; margin-top: 20px; }
        @media (max-width: 1023px) { .hp-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
        @media (max-width: 640px) { .hp-grid { grid-template-columns: 1fr; } }
      `}</style>

      <div className="animate-fade-in">
        <div className="page-header">
          <div>
            <h1 className="page-title">Money Health</h1>
            <p className="page-subtitle">Checked against your own records, nothing estimated from other people</p>
          </div>
        </div>

        {isLoading && <p role="status" style={{ color: 'var(--text-muted)' }}>Checking your money…</p>}
        {isError && <p role="alert" style={{ color: 'var(--danger-text)' }}>I could not load your Money Health. Please try again.</p>}

        {report && (
          <>
            <div className="card" style={{ padding: 20 }}>
              <ScoreRing score={report.score} label={coverageLabel(report)} />
              {isEmpty(report) && (
                <p style={{ marginTop: 14, fontSize: 14, color: 'var(--text-secondary)' }}>
                  Add a few transactions and I will start checking your money.
                </p>
              )}
            </div>

            <div className="hp-grid" role="list" aria-label="Money areas">
              {report.pillars.map((p) => (
                <div key={p.id} role="listitem" style={{ display: 'flex' }}>
                  <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                    <PillarCard pillar={p} onNext={go} />
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {alerts && alerts.length > 0 && (
          <section aria-labelledby="alerts-h" style={{ marginTop: 28 }}>
            <h2 id="alerts-h" style={{ fontSize: 16, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 12 }}>Recent alerts</h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
              {alerts.map((a) => (
                <div key={a.id} style={{ borderRadius: 16, padding: 16, background: SEVERITY[a.severity].bg }}>
                  <h3 style={{ fontSize: 14, fontWeight: 700, color: SEVERITY[a.severity].color }}>{a.title}</h3>
                  <p style={{ fontSize: 13, lineHeight: 1.55, color: 'var(--text-secondary)', marginTop: 4 }}>{a.body}</p>
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </>
  );
}
