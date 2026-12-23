import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';
import { sendMail } from './mail';

jest.mock('./mail', () => ({
  sendMail: jest.fn().mockResolvedValue(undefined),
}));
jest.mock('./google', () => ({ googleEmail: jest.fn() }));
jest.mock('../../prisma/prisma.service', () => ({ PrismaService: class {} }));

describe('password reset', () => {
  const user = { id: 'u1', email: 'a@example.com', password: 'old-hash' };
  const prisma = {
    user: {
      findUnique: jest.fn(({ where }) =>
        Promise.resolve(
          where.email === user.email || where.id === user.id
            ? { ...user }
            : null,
        ),
      ),
      update: jest.fn(({ data }) => {
        user.password = data.password;
        return Promise.resolve(user);
      }),
    },
  };
  const jwt = new JwtService({ secret: 'test' });
  const service = new AuthService(prisma as never, jwt);
  const tokenFromMail = () =>
    /#token=(\S+)/.exec((sendMail as jest.Mock).mock.calls[0][2])![1];

  it('sends nothing for an unknown email', async () => {
    await service.requestPasswordReset('nobody@example.com');
    expect(sendMail).not.toHaveBeenCalled();
  });

  it('mails one link per cooldown, and the link works once', async () => {
    await service.requestPasswordReset(user.email);
    await service.requestPasswordReset(user.email);
    expect(sendMail).toHaveBeenCalledTimes(1);
    const token = tokenFromMail();
    // A reset token must not work as a sign-in token.
    expect(() => jwt.verify(token)).toThrow();

    await service.resetPassword(token, 'new-password');
    expect(await bcrypt.compare('new-password', user.password)).toBe(true);
    await expect(service.resetPassword(token, 'again-123')).rejects.toThrow(
      'invalid or has expired',
    );
  });

  it('rejects junk', async () => {
    await expect(service.resetPassword('junk', 'password123')).rejects.toThrow(
      'invalid or has expired',
    );
  });
});
