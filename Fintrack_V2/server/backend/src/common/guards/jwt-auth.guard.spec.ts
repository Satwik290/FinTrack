import { UnauthorizedException, ExecutionContext } from '@nestjs/common';
import { SignJWT } from 'jose';

process.env.JWT_SECRET = 'test-secret-test-secret-test-secret';
delete process.env.NEON_AUTH_JWKS_URL;
// eslint-disable-next-line @typescript-eslint/no-require-imports
const { JwtAuthGuard } = require('./jwt-auth.guard');

const key = new TextEncoder().encode(process.env.JWT_SECRET);
const ctx = (auth?: string) => {
  const req: { headers: Record<string, string>; user?: unknown } = { headers: auth ? { authorization: auth } : {} };
  return { req, c: { switchToHttp: () => ({ getRequest: () => req }) } as unknown as ExecutionContext };
};

describe('JwtAuthGuard', () => {
  const upsert = jest.fn();
  const guard = new JwtAuthGuard({ user: { upsert } });

  it('accepts a valid token and saves the user once', async () => {
    const t = await new SignJWT({ email: 'a@b.co' }).setProtectedHeader({ alg: 'HS256' }).setSubject('u1').setExpirationTime('1h').sign(key);
    const { req, c } = ctx(`Bearer ${t}`);
    await expect(guard.canActivate(c)).resolves.toBe(true);
    await guard.canActivate(ctx(`Bearer ${t}`).c);
    expect(req.user).toEqual({ sub: 'u1', email: 'a@b.co' });
    expect(upsert).toHaveBeenCalledTimes(1);
  });

  it('rejects missing, forged and expired tokens', async () => {
    const forged = await new SignJWT({}).setProtectedHeader({ alg: 'HS256' }).setSubject('u2').sign(new TextEncoder().encode('secret123'));
    const expired = await new SignJWT({}).setProtectedHeader({ alg: 'HS256' }).setSubject('u3').setExpirationTime('-1h').sign(key);
    for (const h of [undefined, 'Bearer nope', `Bearer ${forged}`, `Bearer ${expired}`])
      await expect(guard.canActivate(ctx(h).c)).rejects.toThrow(UnauthorizedException);
  });
});
