import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class AuthService {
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

  async login(email: string, pass: string): Promise<{ token: string }> {
    const user = await this.prisma.user.findUnique({
      where: { email },
    });

    // One message for both cases so the response does not reveal which emails exist.
    const isMatch = !!user?.password && (await bcrypt.compare(pass, user.password));
    if (!user || !isMatch) throw new UnauthorizedException('Invalid credentials');

    const token = this.jwtService.sign({ sub: user.id, email: user.email });
    return { token };
  }
}
