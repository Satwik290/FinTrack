import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { getRules } from '../health/rules';

@Injectable()
export class CreditScoresService {
  constructor(private readonly prisma: PrismaService) {}

  list(userId: string) {
    return this.prisma.creditScoreEntry.findMany({ where: { userId }, orderBy: { recordedAt: 'desc' } });
  }

  async add(userId: string, dto: { score: number; bureau?: string }) {
    const profile = await this.prisma.userProfile.findUnique({ where: { userId } });
    const { min, max } = getRules(profile?.region ?? 'IN').scoreRange;
    if (dto.score < min || dto.score > max) throw new BadRequestException(`Score must be between ${min} and ${max}`);
    return this.prisma.creditScoreEntry.create({ data: { userId, score: dto.score, bureau: dto.bureau } });
  }
}
