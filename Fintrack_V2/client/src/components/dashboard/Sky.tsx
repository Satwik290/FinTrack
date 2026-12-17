'use client';
import type { Blob } from '@/lib/dashboard/sky';

/** Blurred colour fields behind the hero. Drift only when `animate` (desktop, motion allowed, on-screen). */
export function Sky({ blobs, animate, paused }: { blobs: Blob[]; animate: boolean; paused: boolean }) {
  return (
    <div className="ft-sky" aria-hidden>
      {blobs.map((b, i) => (
        <span
          key={i}
          className={animate ? 'ft-sky-blob is-drifting' : 'ft-sky-blob'}
          style={{
            left: `${b.x}%`,
            top: `${b.y}%`,
            width: b.size,
            height: b.size,
            background: b.color,
            opacity: b.opacity,
            animationDuration: `${13 + i * 3}s`,
            animationDirection: i % 2 ? 'alternate-reverse' : 'alternate',
            animationPlayState: paused ? 'paused' : 'running',
          }}
        />
      ))}
    </div>
  );
}
