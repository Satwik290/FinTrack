import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiTags,
  ApiOperation,
  ApiQuery,
} from '@nestjs/swagger';
import { MutualFundsService } from './mutual-funds.service';
import { LumpsumDto, SipDto } from '../../common/holdings.schema';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

interface ReqUser {
  sub: string;
  email: string;
}

@ApiTags('Mutual Funds')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('mutual-funds')
export class MutualFundsController {
  constructor(private readonly svc: MutualFundsService) {}

  @Get('search')
  @ApiQuery({ name: 'q', required: true })
  @ApiOperation({ summary: 'Search mutual fund schemes via MFAPI.in' })
  search(@Query('q') q: string) {
    return this.svc.search(q ?? '');
  }

  @Get('history/:schemeCode')
  @ApiQuery({ name: 'period', enum: ['1Y', '3Y', '5Y'], required: false })
  @ApiOperation({ summary: 'Get NAV history for a scheme' })
  history(
    @Param('schemeCode') schemeCode: string,
    @Query('period') period: '1Y' | '3Y' | '5Y' = '1Y',
  ) {
    return this.svc.getNavHistory(schemeCode, period);
  }

  @Get('portfolio')
  @ApiOperation({ summary: 'Get all holdings with live P&L' })
  getPortfolio(@CurrentUser() user: ReqUser) {
    return this.svc.getPortfolio(user.sub);
  }

  @Post('holdings/lumpsum')
  @ApiOperation({ summary: 'Add a lumpsum holding' })
  addLumpsum(@CurrentUser() user: ReqUser, @Body() dto: LumpsumDto) {
    return this.svc.addLumpsum(user.sub, dto);
  }

  @Post('holdings/sip')
  @ApiOperation({ summary: 'Add a SIP holding' })
  addSip(@CurrentUser() user: ReqUser, @Body() dto: SipDto) {
    return this.svc.addSip(user.sub, dto);
  }

  @Delete('holdings/:id')
  @ApiOperation({ summary: 'Remove a holding' })
  remove(@CurrentUser() user: ReqUser, @Param('id') id: string) {
    return this.svc.remove(user.sub, id);
  }
}
