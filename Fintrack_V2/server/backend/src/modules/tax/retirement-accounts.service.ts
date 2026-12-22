import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class RetirementAccountsService {
  constructor(private readonly prisma: PrismaService) {}

  list(userId: string) {
    return this.prisma.retirementAccount.findMany({ where: { userId }, orderBy: { updatedAt: 'desc' } });
  }
  add(userId: string, dto: { type: string; balance: number; monthlyContribution?: number | null }) {
    return this.prisma.retirementAccount.create({ data: { ...dto, userId } });
  }
  async remove(userId: string, id: string) {
    await this.prisma.retirementAccount.findFirstOrThrow({ where: { id, userId } });
    return this.prisma.retirementAccount.delete({ where: { id } });
  }
}
