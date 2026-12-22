'use client';

const R = 52;
const C = 2 * Math.PI * R;

/** Score ring. Shows a dash, never a number, when no area has data yet. */
export function ScoreRing({ score, label }: { score: number | null; label: string | null }) {
  const color = score === null ? 'var(--track)' : score >= 75 ? 'var(--success)' : score >= 50 ? 'var(--warning)' : 'var(--danger)';
  return (
    <div className="hs-ring">
      <style>{`
        .hs-ring { display: flex; align-items: center; gap: 18px; }
        .hs-ring-arc { transition: stroke-dashoffset .9s cubic-bezier(.2,.8,.2,1); }
        @media (prefers-reduced-motion: reduce) { .hs-ring-arc { transition: none; } }
      `}</style>
      <svg width="124" height="124" viewBox="0 0 124 124" role="img"
        aria-label={score === null ? 'No Money Health score yet' : `Money Health score ${score} out of 100`}>
        <circle cx="62" cy="62" r={R} fill="none" stroke="var(--track)" strokeWidth="10" />
        {score !== null && (
          <circle className="hs-ring-arc" cx="62" cy="62" r={R} fill="none" stroke={color} strokeWidth="10"
            strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C * (1 - score / 100)} transform="rotate(-90 62 62)" />
        )}
        <text x="62" y="70" textAnchor="middle" fontSize="34" fill="var(--text-primary)"
          style={{ fontFamily: 'var(--font-serif), serif' }}>{score === null ? '–' : score}</text>
      </svg>
      <div>
        <p style={{ fontWeight: 700, fontSize: 16, color: 'var(--text-primary)' }}>Money Health</p>
        <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>{label ?? 'Add some data to see your score'}</p>
      </div>
    </div>
  );
}
