import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class DocumentNotesService {
  constructor(private readonly prisma: PrismaService) {}

  list(userId: string) {
    return this.prisma.documentNote.findMany({ where: { userId }, orderBy: { updatedAt: 'desc' } });
  }

  add(userId: string, dto: { kind: string; location: string }) {
    return this.prisma.documentNote.create({ data: { userId, ...dto } });
  }

  async remove(userId: string, id: string) {
    await this.prisma.documentNote.findFirstOrThrow({ where: { id, userId } });
    return this.prisma.documentNote.delete({ where: { id } });
  }
}
