import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class TaxProfileService {
  constructor(private readonly prisma: PrismaService) {}

  get(userId: string) {
    return this.prisma.taxProfile.findUnique({ where: { userId } });
  }

  put(userId: string, dto: Record<string, any>) {
    const data = { ...dto, deductionsDeclared: dto.deductionsDeclared ?? undefined };
    return this.prisma.taxProfile.upsert({ where: { userId }, create: { userId, ...data } as any, update: data as any });
  }
}
