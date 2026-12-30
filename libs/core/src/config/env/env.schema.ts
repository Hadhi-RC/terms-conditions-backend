export const ALLOWED_ENVS = [
  'development',
  'uat',
  'production',
  'test',
] as const;
export type AppEnvironment = (typeof ALLOWED_ENVS)[number];

export const JWT_SECRET_MIN_LENGTH = 32;

export interface EnvType {
  NODE_ENV: AppEnvironment;
  PORT: number;
  API_PREFIX: string;
  CORS_ORIGIN: string;
  DATABASE_URL: string;
  DATABASE_URL_UNPOOLED?: string;
  JWT_ACCESS_SECRET: string;
  JWT_REFRESH_SECRET: string;
  JWT_ACCESS_EXPIRES_IN: string;
  JWT_REFRESH_EXPIRES_IN: string;
  SMTP_HOST?: string;
  SMTP_PORT?: string;
  SMTP_USER?: string;
  SMTP_PASSWORD?: string;
  SMTP_FROM?: string;
  APP_LOGIN_URL?: string;
}

export function resolveEnvFilePaths(
  envName: string | undefined = process.env.NODE_ENV,
): string[] {
  const normalized = (envName ?? 'development').trim().toLowerCase();
  if (normalized === 'uat') {
    return ['.env.uat', '.env'];
  }
  if (normalized === 'production' || normalized === 'prod') {
    return ['.env.production', '.env'];
  }
  return ['.env.development', '.env'];
}

function requiredString(name: string, value: unknown): string {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value.trim();
}

function optionalString(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const trimmed = value.trim();
  return trimmed === '' ? undefined : trimmed;
}

function positivePort(value: unknown): number {
  const port = Number(value ?? 3000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error('PORT must be an integer between 1 and 65535');
  }
  return port;
}

function normalizeNodeEnv(value: unknown): AppEnvironment {
  const raw = String(value ?? 'development')
    .trim()
    .toLowerCase();
  if (raw === 'dev') return 'development';
  if (raw === 'prod') return 'production';
  if ((ALLOWED_ENVS as readonly string[]).includes(raw)) {
    return raw as AppEnvironment;
  }
  throw new Error(
    `NODE_ENV must be one of: ${ALLOWED_ENVS.join(', ')} (received "${raw}")`,
  );
}

export function parseEnv(config: Record<string, unknown>): EnvType {
  const databaseUrl = requiredString('DATABASE_URL', config.DATABASE_URL);
  const jwtAccessSecret = requiredString(
    'JWT_ACCESS_SECRET',
    config.JWT_ACCESS_SECRET,
  );
  const jwtRefreshSecret = requiredString(
    'JWT_REFRESH_SECRET',
    config.JWT_REFRESH_SECRET,
  );

  if (jwtAccessSecret.length < JWT_SECRET_MIN_LENGTH) {
    throw new Error(
      `JWT_ACCESS_SECRET must contain at least ${JWT_SECRET_MIN_LENGTH} characters`,
    );
  }
  if (jwtRefreshSecret.length < JWT_SECRET_MIN_LENGTH) {
    throw new Error(
      `JWT_REFRESH_SECRET must contain at least ${JWT_SECRET_MIN_LENGTH} characters`,
    );
  }

  return {
    NODE_ENV: normalizeNodeEnv(config.NODE_ENV),
    PORT: positivePort(config.PORT),
    API_PREFIX: optionalString(config.API_PREFIX) ?? 'api/v1',
    CORS_ORIGIN: optionalString(config.CORS_ORIGIN) ?? 'http://localhost:5173',
    DATABASE_URL: databaseUrl,
    DATABASE_URL_UNPOOLED: optionalString(config.DATABASE_URL_UNPOOLED),
    JWT_ACCESS_SECRET: jwtAccessSecret,
    JWT_REFRESH_SECRET: jwtRefreshSecret,
    JWT_ACCESS_EXPIRES_IN:
      optionalString(config.JWT_ACCESS_EXPIRES_IN) ?? '15m',
    JWT_REFRESH_EXPIRES_IN:
      optionalString(config.JWT_REFRESH_EXPIRES_IN) ?? '30d',
    SMTP_HOST: optionalString(config.SMTP_HOST),
    SMTP_PORT: optionalString(config.SMTP_PORT),
    SMTP_USER: optionalString(config.SMTP_USER),
    SMTP_PASSWORD: optionalString(config.SMTP_PASSWORD),
    SMTP_FROM: optionalString(config.SMTP_FROM),
    APP_LOGIN_URL: optionalString(config.APP_LOGIN_URL),
  };
}

export function validateEnvironment(
  config: Record<string, unknown>,
): Record<string, unknown> & EnvType {
  return {
    ...config,
    ...parseEnv(config),
  };
}
