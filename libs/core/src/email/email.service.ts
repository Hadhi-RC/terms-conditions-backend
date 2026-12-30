import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import nodemailer, { type Transporter } from 'nodemailer';
import { EnvService } from '../config/env/index.js';

export interface EmailMessage {
  to: string;
  subject: string;
  text: string;
  html?: string;
}

@Injectable()
export class EmailService {
  private readonly logger = new Logger(EmailService.name);
  private readonly transporter: Transporter | null;
  private readonly fromEmail: string;

  constructor(private readonly envService: EnvService) {
    const smtpUser = this.envService.getArbitrary('SMTP_USER');
    const smtpPassword = this.envService.getArbitrary('SMTP_PASSWORD');
    const smtpHost =
      this.envService.getArbitrary('SMTP_HOST', 'smtp.gmail.com') ??
      'smtp.gmail.com';
    const smtpPort = Number(
      this.envService.getArbitrary('SMTP_PORT', '465') ?? '465',
    );
    this.fromEmail = smtpUser ?? 'hadhi@retailcloud.com';
    this.transporter =
      smtpUser && smtpPassword
        ? nodemailer.createTransport({
            host: smtpHost,
            port: smtpPort,
            secure: smtpPort === 465,
            auth: { user: smtpUser, pass: smtpPassword },
          })
        : null;
  }

  async send(message: EmailMessage): Promise<void> {
    if (!this.transporter) {
      this.logger.warn(
        `Email delivery skipped for ${message.to}: SMTP_USER or SMTP_PASSWORD is not configured`,
      );
      throw new ServiceUnavailableException(
        'Email delivery is not configured. Add SMTP_USER and SMTP_PASSWORD to the API environment.',
      );
    }
    try {
      await this.transporter.sendMail({
        to: message.to,
        from: this.fromEmail,
        subject: message.subject,
        text: message.text,
        html: message.html,
      });
    } catch (error) {
      this.logger.error(
        'Invitation email delivery failed',
        error instanceof Error ? error.message : undefined,
      );
      throw new ServiceUnavailableException(
        'Unable to send the invitation email. Check the Gmail SMTP settings and App Password.',
      );
    }
  }
}
