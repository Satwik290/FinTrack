import { Module } from '@nestjs/common';
import { ProfileController } from './profile.controller';
import { ProfileService } from './profile.service';
import { CreditScoresService } from './credit-scores.service';
import { DocumentNotesService } from './document-notes.service';

@Module({
  controllers: [ProfileController],
  providers: [ProfileService, CreditScoresService, DocumentNotesService],
})
export class ProfileModule {}
