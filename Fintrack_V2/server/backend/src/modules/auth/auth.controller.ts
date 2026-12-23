import {
  Body,
  Controller,
  Get,
  Post,
  HttpCode,
  HttpStatus,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiTags,
  ApiOperation,
  ApiResponse,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthService } from './auth.service';
import {
  SignupDto,
  LoginDto,
  ForgotPasswordDto,
  ResetPasswordDto,
  PasswordDto,
  CodeDto,
  GoogleDto,
} from './auth.schema';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {} //

  @Post('signup')
  @ApiOperation({ summary: 'Register a new user' }) //
  @ApiResponse({ status: 201, description: 'User created successfully.' })
  async signup(@Body() body: SignupDto) {
    // Await the service call to fix the 'require-await' ESLint error
    // Ensure both email and password are passed to match AuthService.signup(email, pass)
    return await this.authService.signup(body.email, body.password); //
  }

  @Post('google')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Sign in with a Google ID token' })
  googleLogin(@Body() body: GoogleDto) {
    return this.authService.googleLogin(body.credential);
  }

  @Post('forgot-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Email a password reset link' })
  async forgotPassword(@Body() body: ForgotPasswordDto) {
    await this.authService.requestPasswordReset(body.email);
    return { ok: true };
  }

  @Post('reset-password')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Set a new password from a reset link' })
  async resetPassword(@Body() body: ResetPasswordDto) {
    await this.authService.resetPassword(body.token, body.password);
    return { ok: true };
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Login user and return JWT token' }) //
  @ApiResponse({ status: 200, description: 'Login successful.' })
  @ApiResponse({ status: 401, description: 'Invalid credentials.' })
  async login(@Body() body: LoginDto) {
    // Await the service call and pass both required arguments
    return await this.authService.login(body.email, body.password, body.code);
  }

  @Get('2fa')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  totpStatus(@CurrentUser() u: { sub: string }) {
    return this.authService.totpStatus(u.sub);
  }

  @Post('2fa/setup')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  setupTotp(@CurrentUser() u: { sub: string }, @Body() body: PasswordDto) {
    return this.authService.setupTotp(u.sub, body.password);
  }

  @Post('2fa/enable')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  enableTotp(@CurrentUser() u: { sub: string }, @Body() body: CodeDto) {
    return this.authService.enableTotp(u.sub, body.code);
  }

  @Post('2fa/disable')
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  disableTotp(@CurrentUser() u: { sub: string }, @Body() body: CodeDto) {
    return this.authService.disableTotp(u.sub, body.code);
  }
}
