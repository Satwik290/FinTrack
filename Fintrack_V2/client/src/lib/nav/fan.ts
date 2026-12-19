/** Positions (px from the + centre, y negative = above) for `count` buttons on a 140° arc, never wider than `halfWidth`. */
export function fanPositions(count: number, radius: number, halfWidth: number): { x: number; y: number }[] {
  if (count <= 0) return [];
  if (count === 1) return [{ x: 0, y: -radius }];
  return Array.from({ length: count }, (_, i) => {
    const a = ((-70 + (140 * i) / (count - 1)) * Math.PI) / 180;
    const x = Math.max(-halfWidth, Math.min(halfWidth, radius * Math.sin(a)));
    return { x, y: -radius * Math.cos(a) };
  });
}
