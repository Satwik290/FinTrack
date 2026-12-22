import { Module } from '@nestjs/common';
import { CopilotController } from './copilot.controller';
import { CopilotService } from './copilot.service';
import { PrismaModule } from '../../prisma/prisma.module';
import { ConfigModule } from '@nestjs/config';
import { WealthModule } from '../wealth/wealth.module';
import { HealthModule } from '../health/health.module';

@Module({
  imports: [PrismaModule, ConfigModule, WealthModule, HealthModule],
  controllers: [CopilotController],
  providers: [CopilotService],
  exports: [CopilotService],
})
export class CopilotModule {}
