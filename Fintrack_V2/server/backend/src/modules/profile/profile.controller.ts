import { Body, Controller, Delete, Get, Param, Post, Put, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { createZodDto } from 'nestjs-zod';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { ProfileService } from './profile.service';
import { CreditScoresService } from './credit-scores.service';
import { DocumentNotesService } from './document-notes.service';
import { creditScoreSchema, documentNoteSchema, profileSchema } from './profile.schema';

class ProfileDto extends createZodDto(profileSchema) {}
class CreditScoreDto extends createZodDto(creditScoreSchema) {}
class DocumentNoteDto extends createZodDto(documentNoteSchema) {}
interface ReqUser { sub: string; email: string }

@ApiTags('Profile')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller()
export class ProfileController {
  constructor(
    private readonly profile: ProfileService,
    private readonly scores: CreditScoresService,
    private readonly notes: DocumentNotesService,
  ) {}

  @Get('profile') getProfile(@CurrentUser() u: ReqUser) { return this.profile.get(u.sub); }
  @Put('profile') putProfile(@CurrentUser() u: ReqUser, @Body() b: ProfileDto) { return this.profile.put(u.sub, b); }

  @Get('credit-scores') listScores(@CurrentUser() u: ReqUser) { return this.scores.list(u.sub); }
  @Post('credit-scores') addScore(@CurrentUser() u: ReqUser, @Body() b: CreditScoreDto) { return this.scores.add(u.sub, b); }

  @Get('document-notes') listNotes(@CurrentUser() u: ReqUser) { return this.notes.list(u.sub); }
  @Post('document-notes') addNote(@CurrentUser() u: ReqUser, @Body() b: DocumentNoteDto) { return this.notes.add(u.sub, b); }
  @Delete('document-notes/:id') removeNote(@CurrentUser() u: ReqUser, @Param('id') id: string) { return this.notes.remove(u.sub, id); }
}
