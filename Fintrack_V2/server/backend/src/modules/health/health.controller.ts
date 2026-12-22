import { Controller, Get, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { HealthService } from './health.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

interface ReqUser {
  sub: string;
  email: string;
}

@ApiTags('Health')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('health')
export class HealthController {
  constructor(private readonly svc: HealthService) {}

  @Get()
  @ApiOperation({ summary: 'Money Health: status of the six money pillars, from the user\'s own data' })
  getReport(@CurrentUser() user: ReqUser) {
    return this.svc.getReport(user.sub);
  }
}
