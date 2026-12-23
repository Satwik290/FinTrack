import { JwtService } from '@nestjs/jwt';
import { AuthService } from './auth.service';
import { googleEmail } from './google';

jest.mock('./mail', () => ({ sendMail: jest.fn() }));
jest.mock('./google', () => ({ googleEmail: jest.fn() }));
jest.mock('../../prisma/prisma.service', () => ({ PrismaService: class {} }));

describe('google sign-in', () => {
  const users: { id: string; email: string; password: string | null }[] = [
    { id: 'u1', email: 'has-password@example.com', password: 'hash' },
  ];
  const prisma = {
    user: {
      findUnique: jest.fn(({ where }) =>
        Promise.resolve(users.find((u) => u.email === where.email) ?? null),
      ),
      create: jest.fn(({ data }) => {
        const user = { id: `u${users.length + 1}`, password: null, ...data };
        users.push(user);
        return Promise.resolve(user);
      }),
    },
  };
  const jwt = new JwtService({ secret: 'test' });
  const service = new AuthService(prisma as never, jwt);
  const as = (email: string | null) =>
    (googleEmail as jest.Mock).mockResolvedValueOnce(email);

  it('rejects a token Google did not sign', async () => {
    as(null);
    await expect(service.googleLogin('x')).rejects.toThrow('failed');
  });

  it('creates the account once, then reuses it', async () => {
    as('new@example.com');
    const first = await service.googleLogin('x');
    as('new@example.com');
    await service.googleLogin('x');
    expect(users).toHaveLength(2);
    expect(jwt.verify(first.token).sub).toBe('u2');
  });

  it('never takes over a password account', async () => {
    // Sign-up does not verify email, so someone else may have set that password.
    as('has-password@example.com');
    await expect(service.googleLogin('x')).rejects.toThrow('with your password');
  });
});
