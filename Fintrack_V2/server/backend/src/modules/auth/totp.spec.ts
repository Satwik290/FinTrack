import { base32, matchTotp } from './totp';

describe('totp', () => {
  // RFC 6238 test secret; its SHA-1 code at T=59s ends in 287082.
  const secret = base32(Buffer.from('12345678901234567890'));

  it('encodes the secret as base32', () => {
    expect(secret).toBe('GEZDGNBVGY3TQOJQGEZDGNBVGY3TQOJQ');
  });

  it('accepts the current code, allowing one step of clock drift', () => {
    expect(matchTotp(secret, '287082', 59_000)).toBe(1);
    expect(matchTotp(secret, '287082', 89_000)).toBe(1);
    expect(matchTotp(secret, '287082', 150_000)).toBeNull();
    expect(matchTotp(secret, '000000', 59_000)).toBeNull();
  });
});
