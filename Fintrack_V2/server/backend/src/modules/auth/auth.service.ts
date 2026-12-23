import {
  BadRequestException,
  HttpException,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { createHash, randomBytes } from 'crypto';
import { PrismaService } from '../../prisma/prisma.service';
import { sendMail } from './mail';
import { googleEmail } from './google';
import { base32, matchTotp } from './totp';

// Signing with the current hash makes a link single-use without a database table.
const resetSecret = (hash: string) => `${process.env.JWT_SECRET}:${hash}`;

const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');

@Injectable()
export class AuthService {
  // ponytail: per-process cooldown; use a shared rate limiter if the API runs more than one instance
  private readonly resetSentAt = new Map<string, number>();
  // ponytail: per-process too; same upgrade path as above
  private readonly codeFails = new Map<string, { n: number; at: number }>();
  private readonly usedStep = new Map<string, number>();

  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  async signup(
    email: string,
    pass: string,
  ): Promise<{ id: string; email: string }> {
    const hashed = await bcrypt.hash(pass, 10);

    const user = await this.prisma.user.create({
      data: { email, password: hashed },
    });

    return { id: user.id, email: user.email };
  }

  async login(
    email: string,
    pass: string,
    code?: string,
  ): Promise<{ token: string } | { otpRequired: true }> {
    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    // One message for both cases so the response does not reveal which emails exist.
    const isMatch =
      !!user?.password && (await bcrypt.compare(pass, user.password));
    if (!user || !isMatch)
      throw new UnauthorizedException('Invalid credentials');

    if (user.totpEnabled) {
      if (!code) return { otpRequired: true };
      await this.checkCode(user, code);
    }

    const token = this.jwtService.sign({ sub: user.id, email: user.email });
    return { token };
  }

  async googleLogin(credential: string): Promise<{ token: string }> {
    const email = await googleEmail(credential);
    if (!email) throw new BadRequestException('Google sign-in failed');

    let user = await this.prisma.user.findUnique({ where: { email } });
    // Sign-up does not verify email, so a password account may not belong to
    // this person. Linking it would share the account with whoever made it.
    if (user?.password)
      throw new BadRequestException(
        'This email already has an account. Log in with your password.',
      );
    user ??= await this.prisma.user.create({ data: { email } });

    return {
      token: this.jwtService.sign({ sub: user.id, email: user.email }),
    };
  }

  async totpStatus(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    return { enabled: !!user?.totpEnabled };
  }

  async setupTotp(userId: string, pass: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user?.password || !(await bcrypt.compare(pass, user.password)))
      throw new BadRequestException('Wrong password');
    if (user.totpEnabled)
      throw new BadRequestException('Two-factor sign-in is already on');
    const secret = base32(randomBytes(20));
    await this.prisma.user.update({
      where: { id: userId },
      data: { totpSecret: secret },
    });
    const label = encodeURIComponent(`FinTrack:${user.email}`);
    return {
      secret,
      url: `otpauth://totp/${label}?secret=${secret}&issuer=FinTrack`,
    };
  }

  async enableTotp(userId: string, code: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user?.totpSecret || matchTotp(user.totpSecret, code) === null)
      throw new BadRequestException('Wrong code');
    const recoveryCodes = Array.from({ length: 8 }, () =>
      randomBytes(5).toString('hex'),
    );
    await this.prisma.user.update({
      where: { id: userId },
      data: { totpEnabled: true, totpRecovery: recoveryCodes.map(sha256) },
    });
    return { recoveryCodes };
  }

  async disableTotp(userId: string, code: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (!user?.totpEnabled)
      throw new BadRequestException('Two-factor sign-in is off');
    await this.checkCode(user, code);
    await this.prisma.user.update({
      where: { id: userId },
      data: { totpEnabled: false, totpSecret: null, totpRecovery: [] },
    });
    return { enabled: false };
  }

  /** Accepts an app code (not reused) or a backup code (spent once). Five misses lock for 15 minutes. */
  private async checkCode(
    user: { id: string; totpSecret: string | null; totpRecovery: string[] },
    code: string,
  ): Promise<void> {
    let fails = this.codeFails.get(user.id);
    if (!fails || Date.now() - fails.at > 15 * 60_000)
      fails = { n: 0, at: Date.now() };
    if (fails.n >= 5)
      throw new HttpException('Too many tries. Wait 15 minutes.', 429);

    const step = user.totpSecret ? matchTotp(user.totpSecret, code) : null;
    if (step !== null && step > (this.usedStep.get(user.id) ?? 0)) {
      this.usedStep.set(user.id, step);
    } else {
      const hash = sha256(code.toLowerCase());
      if (!user.totpRecovery.includes(hash)) {
        this.codeFails.set(user.id, { n: fails.n + 1, at: fails.at });
        throw new BadRequestException('Wrong code');
      }
      await this.prisma.user.update({
        where: { id: user.id },
        data: { totpRecovery: user.totpRecovery.filter((h) => h !== hash) },
      });
    }
    this.codeFails.delete(user.id);
  }

  /** Resolves the same way whether or not the account exists. */
  async requestPasswordReset(email: string): Promise<void> {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user?.password) return;
    if (Date.now() - (this.resetSentAt.get(user.id) ?? 0) < 60_000) return;
    this.resetSentAt.set(user.id, Date.now());

    const token = this.jwtService.sign(
      { sub: user.id },
      { secret: resetSecret(user.password), expiresIn: '30m' },
    );
    const site = process.env.FRONTEND_URL || 'http://localhost:3000';
    // Not awaited, so response time does not reveal which emails exist.
    void sendMail(
      user.email,
      'Reset your FinTrack password',
      `Open this link to set a new password. It works once, for 30 minutes.\n\n${site}/auth/reset#token=${token}\n\nIf you did not ask for this, ignore this email.`,
    ).catch((err: unknown) =>
      new Logger(AuthService.name).error('Reset mail failed', String(err)),
    );
  }

  async resetPassword(token: string, pass: string): Promise<void> {
    const invalid = new BadRequestException(
      'This reset link is invalid or has expired',
    );
    const sub = this.jwtService.decode<{ sub?: string } | null>(token)?.sub;
    if (!sub) throw invalid;
    const user = await this.prisma.user.findUnique({ where: { id: sub } });
    if (!user?.password) throw invalid;
    try {
      this.jwtService.verify(token, { secret: resetSecret(user.password) });
    } catch {
      throw invalid;
    }
    const password = await bcrypt.hash(pass, 10);
    await this.prisma.user.update({
      where: { id: user.id },
      data: { password },
    });
  }
}
