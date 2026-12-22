import { Body, Controller, Delete, Get, Param, Patch, Post, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { createZodDto } from 'nestjs-zod';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { TaxProfileService } from './tax-profile.service';
import { RetirementAccountsService } from './retirement-accounts.service';
import { EstateItemsService } from './estate-items.service';
import { estateItemPatchSchema, estateItemSchema, retirementAccountSchema, taxProfileSchema } from './tax.schema';

class TaxProfileDto extends createZodDto(taxProfileSchema) {}
class RetirementDto extends createZodDto(retirementAccountSchema) {}
class EstateDto extends createZodDto(estateItemSchema) {}
class EstatePatchDto extends createZodDto(estateItemPatchSchema) {}
interface ReqUser { sub: string; email: string }

@ApiTags('Tax, retirement and estate')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller()
export class TaxController {
  constructor(
    private readonly tax: TaxProfileService,
    private readonly retirement: RetirementAccountsService,
    private readonly estate: EstateItemsService,
  ) {}

  @Get('tax-profile') getTax(@CurrentUser() u: ReqUser) { return this.tax.get(u.sub); }
  @Put('tax-profile') putTax(@CurrentUser() u: ReqUser, @Body() b: TaxProfileDto) { return this.tax.put(u.sub, b); }

  @Get('retirement-accounts') listRet(@CurrentUser() u: ReqUser) { return this.retirement.list(u.sub); }
  @Post('retirement-accounts') addRet(@CurrentUser() u: ReqUser, @Body() b: RetirementDto) { return this.retirement.add(u.sub, b); }
  @Delete('retirement-accounts/:id') delRet(@CurrentUser() u: ReqUser, @Param('id') id: string) { return this.retirement.remove(u.sub, id); }

  @Get('estate-items') listEstate(@CurrentUser() u: ReqUser) { return this.estate.list(u.sub); }
  @Post('estate-items') addEstate(@CurrentUser() u: ReqUser, @Body() b: EstateDto) { return this.estate.add(u.sub, b); }
  @Patch('estate-items/:id') patchEstate(@CurrentUser() u: ReqUser, @Param('id') id: string, @Body() b: EstatePatchDto) { return this.estate.update(u.sub, id, b); }
  @Delete('estate-items/:id') delEstate(@CurrentUser() u: ReqUser, @Param('id') id: string) { return this.estate.remove(u.sub, id); }
}
