import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';
import { codeAt } from './totp';

jest.mock('./mail', () => ({ sendMail: jest.fn() }));
jest.mock('./google', () => ({ googleEmail: jest.fn() }));
jest.mock('../../prisma/prisma.service', () => ({ PrismaService: class {} }));

describe('two-factor sign-in', () => {
  const user = {
    id: 'u1',
    email: 'a@example.com',
    password: bcrypt.hashSync('password123', 4),
    totpSecret: null as string | null,
    totpEnabled: false,
    totpRecovery: [] as string[],
  };
  const prisma = {
    user: {
      findUnique: jest.fn(() => Promise.resolve({ ...user })),
      update: jest.fn(({ data }) => {
        Object.assign(user, data);
        return Promise.resolve({ ...user });
      }),
    },
  };
  const service = new AuthService(
    prisma as never,
    new JwtService({ secret: 'test' }),
  );
  const login = (code?: string) =>
    service.login(user.email, 'password123', code);
  // Computed the same way an authenticator app would.
  const currentCode = () =>
    codeAt(user.totpSecret!, Math.floor(Date.now() / 30_000));
  let recovery: string[];

  it('needs the password to set up, and a code to switch on', async () => {
    await expect(service.setupTotp('u1', 'wrong')).rejects.toThrow();
    const { url } = await service.setupTotp('u1', 'password123');
    expect(url).toContain(`secret=${user.totpSecret}`);
    expect(await login()).toHaveProperty('token');

    recovery = (await service.enableTotp('u1', currentCode())).recoveryCodes;
    expect(recovery).toHaveLength(8);
    expect(user.totpRecovery).not.toContain(recovery[0]);
  });

  it('asks for a code, and takes a backup code once', async () => {
    expect(await login()).toEqual({ otpRequired: true });
    expect(await login(recovery[0])).toHaveProperty('token');
    await expect(login(recovery[0])).rejects.toThrow('Wrong code');
  });

  it('blocks guessing after five wrong codes', async () => {
    for (let i = 0; i < 4; i++)
      await expect(login('nope')).rejects.toThrow('Wrong code');
    await expect(login(recovery[1])).rejects.toThrow('Too many');
  });
});
