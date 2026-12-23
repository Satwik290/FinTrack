const pad = (n: number) => String(n).padStart(2, '0');

/** Calendar date in the server's own time zone (toISOString would shift it to UTC). */
export const localIso = (d: Date) =>
  `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;

/** The latest date it can be for any user: some are up to 14 hours ahead of UTC. */
export const latestToday = (now = Date.now()) =>
  new Date(now + 14 * 3_600_000).toISOString().slice(0, 10);
