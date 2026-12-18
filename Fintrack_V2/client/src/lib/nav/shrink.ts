/** Desktop bar: shrink past 24px, expand under 8px, keep the previous state in between (no flicker). */
export function desktopShrunk(prev: boolean, y: number): boolean {
  if (y > 24) return true;
  if (y < 8) return false;
  return prev;
}

export interface PhoneBarState { condensed: boolean; anchor: number }
export const PHONE_BAR_START: PhoneBarState = { condensed: false, anchor: 0 };

const PHONE_TOP = 80;
const TRAVEL = 8;

/** Phone tab bar: condense on downward travel past 80px, expand on upward travel, ignore small wobbles. */
export function phoneBarNext(prev: PhoneBarState, y: number): PhoneBarState {
  if (y <= PHONE_TOP) return { condensed: false, anchor: y };
  if (y - prev.anchor > TRAVEL) return { condensed: true, anchor: y };
  if (prev.anchor - y > TRAVEL) return { condensed: false, anchor: y };
  if (prev.condensed && y > prev.anchor) return { condensed: true, anchor: y };
  if (!prev.condensed && y < prev.anchor) return { condensed: false, anchor: y };
  return prev;
}
