import { Module } from '@nestjs/common';
import { TaxController } from './tax.controller';
import { TaxProfileService } from './tax-profile.service';
import { RetirementAccountsService } from './retirement-accounts.service';
import { EstateItemsService } from './estate-items.service';

@Module({
  controllers: [TaxController],
  providers: [TaxProfileService, RetirementAccountsService, EstateItemsService],
})
export class TaxModule {}
