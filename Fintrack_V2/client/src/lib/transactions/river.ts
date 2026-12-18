export interface Anchor {
  y: number;
  w: number;
}

/** Width grows with the square root of the day's spend so one huge day doesn't flatten the rest. */
export function riverAnchors(days: { y: number; spend: number }[], o: { minW: number; maxW: number }): Anchor[] {
  const max = Math.max(0, ...days.map((d) => d.spend));
  return days.map((d) => ({ y: d.y, w: max > 0 ? o.minW + (o.maxW - o.minW) * Math.sqrt(d.spend / max) : o.minW }));
}

const n = (v: number) => Math.round(v * 100) / 100;

/** One closed ribbon: right edge down, left edge back up, cubic curves with vertical-midpoint controls. */
export function riverPath(anchors: Anchor[], cx: number, bottom: number): string {
  if (anchors.length === 0) return '';
  const edge = (side: 1 | -1) => anchors.map((a) => ({ x: cx + (side * a.w) / 2, y: a.y }));
  const right = edge(1);
  const left = edge(-1);
  const last = anchors.length - 1;

  const d = [`M ${n(right[0].x)} 0`, `L ${n(right[0].x)} ${n(right[0].y)}`];
  for (let i = 1; i <= last; i++) {
    const a = right[i - 1];
    const b = right[i];
    const m = (a.y + b.y) / 2;
    d.push(`C ${n(a.x)} ${n(m)} ${n(b.x)} ${n(m)} ${n(b.x)} ${n(b.y)}`);
  }
  d.push(`L ${n(right[last].x)} ${n(bottom)}`, `L ${n(left[last].x)} ${n(bottom)}`, `L ${n(left[last].x)} ${n(left[last].y)}`);
  for (let i = last - 1; i >= 0; i--) {
    const a = left[i + 1];
    const b = left[i];
    const m = (a.y + b.y) / 2;
    d.push(`C ${n(a.x)} ${n(m)} ${n(b.x)} ${n(m)} ${n(b.x)} ${n(b.y)}`);
  }
  d.push(`L ${n(left[0].x)} 0`, 'Z');
  return d.join(' ');
}
