/** Desktop bar: shrink past 24px, expand under 8px, keep the previous state in between (no flicker). */
export function desktopShrunk(prev: boolean, y: number): boolean {
  if (y > 24) return true;
  if (y < 8) return false;
  return prev;
}
