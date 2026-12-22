import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import type { ProfileInput } from './profile.schema';

@Injectable()
export class ProfileService {
  constructor(private readonly prisma: PrismaService) {}

  get(userId: string) {
    return this.prisma.userProfile.findUnique({ where: { userId } });
  }

  put(userId: string, dto: ProfileInput) {
    return this.prisma.userProfile.upsert({
      where: { userId },
      create: { ...dto, userId },
      update: dto,
    });
  }
}
