import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class EstateItemsService {
  constructor(private readonly prisma: PrismaService) {}

  list(userId: string) {
    return this.prisma.estateItem.findMany({ where: { userId }, orderBy: { label: 'asc' } });
  }
  add(userId: string, dto: Record<string, any>) {
    return this.prisma.estateItem.create({ data: { lastReviewed: new Date(), ...dto, userId } as any });
  }
  async update(userId: string, id: string, dto: Record<string, any>) {
    await this.prisma.estateItem.findFirstOrThrow({ where: { id, userId } });
    return this.prisma.estateItem.update({ where: { id }, data: { lastReviewed: new Date(), ...dto } as any });
  }
  async remove(userId: string, id: string) {
    await this.prisma.estateItem.findFirstOrThrow({ where: { id, userId } });
    return this.prisma.estateItem.delete({ where: { id } });
  }
}
