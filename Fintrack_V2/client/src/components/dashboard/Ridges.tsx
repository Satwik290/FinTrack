'use client';
import { useState } from 'react';

export interface RidgeMark {
  x: number; // 0..1 across the ridge width
  label: string;
}

const W = 600;

/**
 * Stacked net-worth ridges (shape only, no axis numbers). Back ridges are earlier
 * months; the white front ridge is now and ends in a "you are here" dot.
 */
export function Ridges({ ridges, labels, marks, height, animate }: {
  ridges: number[][];
  labels: string[];
  marks: RidgeMark[];
  height: number;
  animate: boolean;
}) {
  const [hover, setHover] = useState<number | null>(null);
  const n = ridges.length;
  const amp = height * 0.6;
  const step = height * 0.07;
  const base = (k: number) => height - Math.max(8, height * 0.1) - (n - 1 - k) * step;
  const y = (v: number, k: number) => (base(k) - v * amp).toFixed(1);
  const line = (r: number[], k: number) =>
    r.map((v, i) => `${((i / Math.max(r.length - 1, 1)) * W).toFixed(1)},${y(v, k)}`).join(' ');
  const front = ridges[n - 1];
  const endY = Number(y(front[front.length - 1], n - 1));

  return (
    <div className="ft-ridges" style={{ height }}>
      <svg viewBox={`0 0 ${W} ${height}`} preserveAspectRatio="none" width="100%" height={height} role="img" aria-label="Net worth history by month">
        {ridges.map((r, k) => {
          const pts = line(r, k);
          const cls = `ft-ridge${k === n - 1 ? ' is-front' : ''}${hover === k ? ' is-hover' : ''}${animate ? ' is-drawing' : ''}`;
          return (
            <g
              key={k}
              tabIndex={labels[k] ? 0 : -1}
              aria-label={labels[k]}
              onMouseEnter={() => setHover(k)}
              onMouseLeave={() => setHover(null)}
              onFocus={() => setHover(k)}
              onBlur={() => setHover(null)}
            >
              <polygon points={`0,${height} ${pts} ${W + 80},${y(r[r.length - 1], k)} ${W + 80},${height}`} className="ft-ridge-fill" />
              <polyline points={pts} className={cls} style={{ animationDelay: `${k * 0.1}s` }} />
            </g>
          );
        })}
      </svg>
      <span className={`ft-ridge-dot${animate ? ' is-pulsing' : ''}`} style={{ top: endY }} aria-hidden />
      {hover !== null && labels[hover] && <span className="ft-ridge-label">{labels[hover]}</span>}
      {marks.map((m) => (
        <span key={m.label + m.x} className="ft-ridge-mark" style={{ left: `${Math.min(Math.max(m.x, 0.04), 0.8) * 100}%` }}>
          {m.label} ↘
        </span>
      ))}
    </div>
  );
}
