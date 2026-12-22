import { Controller, Post, Get, Body, UseGuards } from '@nestjs/common';
import { CopilotService } from './copilot.service';
import { CommandService } from './command/command.service';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';

interface RequestUser {
  sub: string;
  email: string;
}

@Controller('copilot')
@UseGuards(JwtAuthGuard)
export class CopilotController {
  constructor(
    private readonly copilotService: CopilotService,
    private readonly command: CommandService,
  ) {}

  /** Parse only: never writes. `kind: none` means fall back to /copilot/chat. */
  @Post('command')
  parse(@CurrentUser() user: RequestUser, @Body() body: unknown) {
    return this.command.parse(user.sub, body);
  }

  /** Text read on the user's device from a bill, tax document or holdings screenshot. Parse only. */
  @Post('command/document')
  document(@CurrentUser() user: RequestUser, @Body() body: unknown) {
    return this.command.document(user.sub, body);
  }

  /** The only route that writes. Re-validates the (possibly edited) action. */
  @Post('command/confirm')
  confirm(@CurrentUser() user: RequestUser, @Body() body: unknown) {
    return this.command.confirm(user.sub, body);
  }

  @Post('chat')
  async chat(
    @CurrentUser() user: RequestUser,
    @Body('transcript') transcript: string,
    @Body('aiConsent') aiConsent?: boolean,
  ) {
    const response = await this.copilotService.processQuery(
      user.sub,
      transcript,
      aiConsent === true,
    );
    return { response };
  }

  @Get('greeting')
  async greeting(@CurrentUser() user: RequestUser) {
    return { response: await this.copilotService.greeting(user.sub) };
  }
}
