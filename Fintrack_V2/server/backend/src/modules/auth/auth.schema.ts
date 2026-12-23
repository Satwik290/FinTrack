import { createZodDto } from 'nestjs-zod';
import { ApiProperty } from '@nestjs/swagger';
import { z } from 'zod';

export const SignupSchema = z.object({
  email: z.email(),
  password: z.string().min(6),
});

export class SignupDto extends createZodDto(SignupSchema) {
  @ApiProperty({ example: 'user@example.com' })
  email!: string;

  @ApiProperty({ example: 'password123' })
  password!: string;
}

export const LoginSchema = z.object({
  email: z.email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
  code: z.string().trim().max(20).optional(),
});

export class LoginDto extends createZodDto(LoginSchema) {
  @ApiProperty({
    example: 'user@example.com',
    description: 'The registered email address of the user',
  })
  email!: string;

  @ApiProperty({
    example: 'password123',
    description: 'The user password',
    format: 'password',
  })
  password!: string;

  @ApiProperty({ required: false, description: 'Two-factor or backup code' })
  code?: string;
}

export const ForgotPasswordSchema = z.object({ email: z.email() });

export class ForgotPasswordDto extends createZodDto(ForgotPasswordSchema) {
  @ApiProperty({ example: 'user@example.com' })
  email!: string;
}

export const ResetPasswordSchema = z.object({
  token: z.string().min(1),
  password: z.string().min(8).max(72),
});

export class ResetPasswordDto extends createZodDto(ResetPasswordSchema) {
  @ApiProperty()
  token!: string;

  @ApiProperty({ format: 'password' })
  password!: string;
}

export class PasswordDto extends createZodDto(
  z.object({ password: z.string().min(1) }),
) {}

export class CodeDto extends createZodDto(
  z.object({ code: z.string().trim().min(1).max(20) }),
) {}

export class GoogleDto extends createZodDto(
  z.object({ credential: z.string().min(1).max(4096) }),
) {}
