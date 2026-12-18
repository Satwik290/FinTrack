'use client';
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useState, type RefObject } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { riverAnchors, riverPath } from '@/lib/transactions/river';

export interface RiverDay {
  key: string;
  spend: number;
  heavy: boolean;
}

export const RIVER = {
  desktop: { cx: 36, minW: 6, maxW: 44 },
  phone: { cx: 26, minW: 6, maxW: 36 },
};

/** The spend river: one SVG ribbon through the measured day headers (`[data-day]` inside listRef). */
export function River({ listRef, days, dimmed, isPhone }: { listRef: RefObject<HTMLElement | null>; days: RiverDay[]; dimmed: Set<string>; isPhone: boolean }) {
  const uid = useId().replace(/:/g, '');
  const reduce = useReducedMotion();
  const { cx, minW, maxW } = isPhone ? RIVER.phone : RIVER.desktop;
  const [pos, setPos] = useState<{ ys: Record<string, number>; h: number }>({ ys: {}, h: 0 });
  const [reveal, setReveal] = useState(() => (typeof IntersectionObserver === 'undefined' ? Infinity : 0));
  const sig = days.map((d) => d.key).join(',');

  const measure = useCallback(() => {
    const list = listRef.current;
    if (!list) return;
    const ys: Record<string, number> = {};
    list.querySelectorAll<HTMLElement>('[data-day]').forEach((el) => {
      ys[el.dataset.day!] = el.offsetTop + el.offsetHeight / 2;
    });
    setPos((p) => {
      const same = p.h === list.offsetHeight && Object.keys(ys).length === Object.keys(p.ys).length && Object.entries(ys).every(([k, v]) => p.ys[k] === v);
      return same ? p : { ys, h: list.offsetHeight };
    });
  }, [listRef]);

  useLayoutEffect(() => {
    measure();
  }, [measure, sig, dimmed]);

  useEffect(() => {
    const list = listRef.current;
    if (!list) return;
    const ro = new ResizeObserver(measure);
    ro.observe(list);
    return () => ro.disconnect();
  }, [listRef, measure]);

  // draw-in: the furthest day header seen so far (plus a little) is how far the ribbon is drawn; never shrinks.
  useEffect(() => {
    const list = listRef.current;
    if (!list || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          const el = e.target as HTMLElement;
          const bottom = el.offsetTop + el.offsetHeight / 2 + 120;
          setReveal((r) => Math.max(r, bottom));
        }
      },
      { rootMargin: '0px 0px -8% 0px' },
    );
    list.querySelectorAll('[data-day]').forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [listRef, sig]);

  const geo = useMemo(() => {
    const placed = days.filter((d) => pos.ys[d.key] !== undefined).map((d) => ({ ...d, y: pos.ys[d.key] }));
    const anchors = riverAnchors(placed, { minW, maxW });
    return { placed, d: riverPath(anchors, cx, pos.h) };
  }, [days, pos, cx, minW, maxW]);

  if (!geo.d || pos.h === 0) return null;
  const h = pos.h;
  const W = cx * 2;
  const full = reduce || reveal === Infinity;
  const clipH = full ? h : Math.min(h, reveal);
  const heavy = geo.placed.filter((d) => d.heavy);
  const dur = reduce ? 0 : 0.3;

  return (
    <svg className="ft-river" width={W} height={h} viewBox={`0 0 ${W} ${h}`} aria-hidden focusable="false">
      <defs>
        <linearGradient id={`${uid}-base`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={h}>
          <stop offset="0" style={{ stopColor: '#CFC9FF' }} />
          <stop offset="0.5" style={{ stopColor: 'var(--mint-hi)' }} />
          <stop offset="1" style={{ stopColor: '#DCE5FF' }} />
        </linearGradient>
        <linearGradient id={`${uid}-hot`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2={h}>
          {heavy.flatMap((d) => {
            const o = (y: number) => Math.min(1, Math.max(0, y / h));
            return [
              <stop key={`${d.key}a`} offset={o(d.y - 48)} style={{ stopColor: 'var(--accent-ember)', stopOpacity: 0 }} />,
              <stop key={`${d.key}b`} offset={o(d.y)} style={{ stopColor: 'var(--accent-ember)', stopOpacity: 1 }} />,
              <stop key={`${d.key}c`} offset={o(d.y + 48)} style={{ stopColor: 'var(--warm-hi)', stopOpacity: 0 }} />,
            ];
          })}
        </linearGradient>
        <mask id={`${uid}-dim`} maskUnits="userSpaceOnUse" x="0" y="0" width={W} height={h}>
          <rect x="0" y="0" width={W} height={h} fill="#fff" />
          {geo.placed.map((d, i) =>
            dimmed.has(d.key) ? <rect key={d.key} x="0" y={d.y} width={W} height={(geo.placed[i + 1]?.y ?? h) - d.y} fill="#404040" /> : null,
          )}
        </mask>
        <clipPath id={`${uid}-clip`}>
          <motion.rect x="0" y="0" width={W} initial={false} animate={{ height: clipH }} transition={{ duration: reduce ? 0 : 0.5, ease: [0.16, 1, 0.3, 1] }} />
        </clipPath>
      </defs>
      <g mask={`url(#${uid}-dim)`} clipPath={`url(#${uid}-clip)`}>
        <motion.path key={geo.placed.length} d={geo.d} initial={false} animate={{ d: geo.d }} transition={{ duration: dur }} fill={`url(#${uid}-base)`} />
        {heavy.length > 0 && <motion.path key={`h${geo.placed.length}`} d={geo.d} initial={false} animate={{ d: geo.d }} transition={{ duration: dur }} fill={`url(#${uid}-hot)`} />}
      </g>
    </svg>
  );
}
