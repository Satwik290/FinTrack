import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Request } from 'express';
import { createRemoteJWKSet, jwtVerify } from 'jose';
import { PrismaService } from '../../prisma/prisma.service';

interface JwtPayload {
  sub: string;
  email: string;
}

type AuthenticatedRequest = Request & { user?: JwtPayload };

// Neon Auth tokens (EdDSA) are checked against its public keys.
// Until NEON_AUTH_JWKS_URL is set, legacy HS256 tokens signed with JWT_SECRET still work.
const jwksUrl = process.env.NEON_AUTH_JWKS_URL;
const jwks = jwksUrl ? createRemoteJWKSet(new URL(jwksUrl)) : null;
const hmacKey = process.env.JWT_SECRET
  ? new TextEncoder().encode(process.env.JWT_SECRET)
  : null;

// ponytail: in-memory set of user ids already saved locally; per-process, fine until we scale out
const seen = new Set<string>();

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(private prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = this.extractTokenFromHeader(request);
    if (!token) throw new UnauthorizedException();
    try {
      const { payload } = jwks
        ? await jwtVerify(token, jwks)
        : await jwtVerify(token, hmacKey!);
      const sub = payload.sub;
      const email = typeof payload.email === 'string' ? payload.email : '';
      if (!sub) throw new Error('no sub');
      if (!seen.has(sub)) {
        // First request from a Neon user: create the row our data hangs off.
        await this.prisma.user.upsert({
          where: { id: sub },
          update: {},
          create: { id: sub, email },
        });
        seen.add(sub);
      }
      request.user = { sub, email };
    } catch {
      throw new UnauthorizedException();
    }
    return true;
  }

  private extractTokenFromHeader(request: Request): string | undefined {
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    return type === 'Bearer' ? token : undefined;
  }
}
