/** Local-date ISO string (YYYY-MM-DD) for `from` (default today) plus whole months, clamped to month end. */
export function isoInMonths(months: number, from: Date = new Date()): string {
  const day = from.getDate();
  const d = new Date(from.getFullYear(), from.getMonth() + months, 1);
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, last));
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
