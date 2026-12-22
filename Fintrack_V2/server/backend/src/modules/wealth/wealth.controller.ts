import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  BadRequestException,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags, ApiOperation } from '@nestjs/swagger';
import {
  WealthService,
  LiabilityCategory,
  HISTORY_RANGES,
  HistoryRange,
} from './wealth.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

interface ReqUser {
  sub: string;
  email: string;
}

interface AddAssetBody {
  name: string;
  type: string;
  ticker?: string;
  quantity?: number;
  currentValueInCents: number;
  isLiquid?: boolean | null;
}

interface AddLiabilityBody {
  loanName: string;
  category: LiabilityCategory;
  totalPrincipalInCents: number;
  interestRate: number;
  remainingBalanceInCents: number;
  emiInCents?: number;
  creditLimitInCents?: number;
  dueDate?: string;
}

@ApiTags('Wealth')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('wealth')
export class WealthController {
  constructor(private readonly svc: WealthService) {}

  @Get('summary')
  @ApiOperation({
    summary: 'Full aggregated wealth summary — single source of truth',
  })
  getSummary(@CurrentUser() user: ReqUser) {
    return this.svc.getFullSummary(user.sub);
  }

  @Get('history')
  @ApiOperation({
    summary: 'Net worth snapshots in range (1M, 3M, 1Y, ALL), oldest first',
  })
  getHistory(@CurrentUser() user: ReqUser, @Query('range') range = '1Y') {
    if (!HISTORY_RANGES.includes(range as HistoryRange)) {
      throw new BadRequestException('range must be 1M, 3M, 1Y or ALL');
    }
    return this.svc.getHistory(user.sub, range as HistoryRange);
  }

  @Post('assets')
  @ApiOperation({ summary: 'Add a manual asset' })
  addAsset(@CurrentUser() user: ReqUser, @Body() body: AddAssetBody) {
    return this.svc.addAsset(user.sub, body);
  }

  @Delete('assets/:id')
  @ApiOperation({ summary: 'Remove an asset' })
  removeAsset(@CurrentUser() user: ReqUser, @Param('id') id: string) {
    return this.svc.removeAsset(user.sub, id);
  }

  @Post('liabilities')
  @ApiOperation({ summary: 'Add a liability' })
  addLiability(@CurrentUser() user: ReqUser, @Body() body: AddLiabilityBody) {
    return this.svc.addLiability(user.sub, body);
  }

  @Delete('liabilities/:id')
  @ApiOperation({ summary: 'Remove a liability' })
  removeLiability(@CurrentUser() user: ReqUser, @Param('id') id: string) {
    return this.svc.removeliability(user.sub, id);
  }
}
