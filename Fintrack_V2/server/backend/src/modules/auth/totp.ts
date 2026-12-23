import { createHmac, timingSafeEqual } from 'crypto';

// RFC 6238 with the defaults every authenticator app uses: SHA-1, 6 digits, 30 seconds.
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

export function base32(buf: Buffer): string {
  let bits = '';
  for (const b of buf) bits += b.toString(2).padStart(8, '0');
  return (bits.match(/.{1,5}/g) ?? [])
    .map((c) => ALPHABET[parseInt(c.padEnd(5, '0'), 2)])
    .join('');
}

function unbase32(text: string): Buffer {
  let bits = '';
  for (const c of text) bits += ALPHABET.indexOf(c).toString(2).padStart(5, '0');
  return Buffer.from((bits.match(/.{8}/g) ?? []).map((b) => parseInt(b, 2)));
}

export function codeAt(secret: string, step: number): string {
  const key = unbase32(secret);
  const counter = Buffer.alloc(8);
  counter.writeBigUInt64BE(BigInt(step));
  const h = createHmac('sha1', key).update(counter).digest();
  const n = h.readUInt32BE(h[h.length - 1] & 0xf) & 0x7fffffff;
  return String(n % 1_000_000).padStart(6, '0');
}

/** The time step the code belongs to (now or one either side), or null. */
export function matchTotp(
  secret: string,
  code: string,
  now = Date.now(),
): number | null {
  if (!/^\d{6}$/.test(code)) return null;
  const current = Math.floor(now / 30_000);
  for (const step of [current - 1, current, current + 1]) {
    if (timingSafeEqual(Buffer.from(codeAt(secret, step)), Buffer.from(code)))
      return step;
  }
  return null;
}
