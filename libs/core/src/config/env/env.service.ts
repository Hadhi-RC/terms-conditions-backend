import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService as NestConfigService } from '@nestjs/config';
import { EnvError } from './env.error.js';
import { parseEnv, type EnvType } from './env.schema.js';

@Injectable()
export class EnvService implements OnModuleInit {
  private readonly logger = new Logger(EnvService.name);
  private env!: EnvType;

  constructor(
    private readonly nestConfigService: NestConfigService<EnvType, true>,
  ) {}

  onModuleInit(): void {
    this.logger.log('Initializing environment configuration...');
    try {
      this.validateEnv();
      this.logger.log('Environment configuration initialized successfully');
    } catch (error) {
      this.logger.error(
        'Failed to initialize environment configuration',
        error,
      );
      throw new EnvError('VALIDATION_FAILED', {
        message: 'Environment configuration initialization failed',
        cause: error,
      });
    }
  }

  get<T extends keyof EnvType>(key: T): EnvType[T] {
    try {
      return this.nestConfigService.getOrThrow(key, { infer: true });
    } catch (error) {
      throw new EnvError('VALIDATION_FAILED', {
        message: `Environment variable '${String(key)}' is not defined`,
        cause: error,
      });
    }
  }

  getArbitrary(key: string, defaultValue?: string): string | undefined {
    const value = process.env[key];
    return value !== undefined ? String(value) : defaultValue;
  }

  getAllEnv(): EnvType {
    if (!this.env) {
      this.validateEnv();
    }
    return this.env;
  }

  private validateEnv(): void {
    const rawEnv: Record<string, unknown> = {
      NODE_ENV: this.nestConfigService.get('NODE_ENV'),
      PORT: this.nestConfigService.get('PORT'),
      API_PREFIX: this.nestConfigService.get('API_PREFIX'),
      CORS_ORIGIN: this.nestConfigService.get('CORS_ORIGIN'),
      DATABASE_URL: this.nestConfigService.get('DATABASE_URL'),
      DATABASE_URL_UNPOOLED: this.nestConfigService.get(
        'DATABASE_URL_UNPOOLED',
      ),
      JWT_ACCESS_SECRET: this.nestConfigService.get('JWT_ACCESS_SECRET'),
      JWT_REFRESH_SECRET: this.nestConfigService.get('JWT_REFRESH_SECRET'),
      JWT_ACCESS_EXPIRES_IN: this.nestConfigService.get(
        'JWT_ACCESS_EXPIRES_IN',
      ),
      JWT_REFRESH_EXPIRES_IN: this.nestConfigService.get(
        'JWT_REFRESH_EXPIRES_IN',
      ),
      SMTP_HOST: this.nestConfigService.get('SMTP_HOST'),
      SMTP_PORT: this.nestConfigService.get('SMTP_PORT'),
      SMTP_USER: this.nestConfigService.get('SMTP_USER'),
      SMTP_PASSWORD: this.nestConfigService.get('SMTP_PASSWORD'),
      SMTP_FROM: this.nestConfigService.get('SMTP_FROM'),
      APP_LOGIN_URL: this.nestConfigService.get('APP_LOGIN_URL'),
    };

    try {
      this.env = parseEnv(rawEnv);
    } catch (error) {
      throw new EnvError('VALIDATION_FAILED', {
        message: 'Environment configuration validation failed',
        cause: error,
      });
    }
  }
}
