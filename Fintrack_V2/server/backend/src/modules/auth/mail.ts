import { Logger } from '@nestjs/common';
import { createTransport } from 'nodemailer';

/** Sends through any SMTP provider. SMTP_URL looks like smtps://user:pass@host:465 */
export async function sendMail(to: string, subject: string, text: string) {
  const { SMTP_URL, MAIL_FROM } = process.env;
  if (!SMTP_URL || !MAIL_FROM) {
    // The body is not logged: it carries a reset link.
    new Logger('Mail').warn('SMTP_URL or MAIL_FROM is not set; mail not sent');
    return;
  }
  await createTransport(SMTP_URL).sendMail({
    from: MAIL_FROM,
    to,
    subject,
    text,
  });
}
