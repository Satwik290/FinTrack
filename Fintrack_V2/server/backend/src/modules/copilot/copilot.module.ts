import { Module } from '@nestjs/common';
import { CopilotController } from './copilot.controller';
import { CopilotService } from './copilot.service';
import { PrismaModule } from '../../prisma/prisma.module';
import { ConfigModule } from '@nestjs/config';
import { WealthModule } from '../wealth/wealth.module';
import { HealthModule } from '../health/health.module';
import { TransactionsModule } from '../transactions/transactions.module';
import { BudgetsModule } from '../budgets/budgets.module';
import { GoalsModule } from '../goals/goal.module';
import { CommandService } from './command/command.service';

@Module({
  imports: [PrismaModule, ConfigModule, WealthModule, HealthModule, TransactionsModule, BudgetsModule, GoalsModule],
  controllers: [CopilotController],
  providers: [CopilotService, CommandService],
  exports: [CopilotService],
})
export class CopilotModule {}
