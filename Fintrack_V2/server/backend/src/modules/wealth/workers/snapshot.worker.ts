import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../../../prisma/prisma.service';
import { WealthService } from '../wealth.service';

@Injectable()
export class SnapshotWorker {
  private readonly logger = new Logger(SnapshotWorker.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly wealth: WealthService,
  ) {}

  // Runs at 00:00 on the 1st of every month
  @Cron('0 0 1 * *')
  async takeMonthlySnapshot() {
    this.logger.log('Starting monthly wealth snapshot generation...');
    let users: { id: string }[];
    try {
      users = await this.prisma.user.findMany({ select: { id: true } });
    } catch (error) {
      this.logger.error(`Snapshot worker failed: ${String(error)}`);
      return;
    }

    let saved = 0;
    for (const { id: userId } of users) {
      // One user failing must not cost the rest their month.
      try {
        const { assetsInCents, liabsInCents } =
          await this.wealth.snapshotTotals(userId);
        await this.prisma.netWorthSnapshot.create({
          data: {
            userId,
            totalAssetsInCents: BigInt(assetsInCents),
            totalLiabsInCents: BigInt(liabsInCents),
            netWorthInCents: BigInt(assetsInCents - liabsInCents),
            includesInvestments: true,
          },
        });
        saved++;
      } catch (error) {
        this.logger.error(`Snapshot failed for user ${userId}: ${String(error)}`);
      }
    }
    this.logger.log(`Saved ${saved} of ${users.length} snapshots`);
  }
}
