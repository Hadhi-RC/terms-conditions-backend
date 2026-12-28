import { describe, expect, it } from 'vitest';
import { parseEnv, resolveEnvFilePaths, validateEnvironment } from './env.schema.js';

const BASE = {
  DATABASE_URL: 'postgresql://terms_conditions:change-me@localhost:5432/terms_conditions',
  JWT_ACCESS_SECRET: 'a'.repeat(32),
  JWT_REFRESH_SECRET: 'b'.repeat(32),
};

describe('env.schema', () => {
  it('fails with a clear message when DATABASE_URL is missing', () => {
    expect(() =>
      parseEnv({
        JWT_ACCESS_SECRET: BASE.JWT_ACCESS_SECRET,
        JWT_REFRESH_SECRET: BASE.JWT_REFRESH_SECRET,
      }),
    ).toThrow('Missing required environment variable: DATABASE_URL');
  });

  it('rejects JWT secrets shorter than 32 characters', () => {
    expect(() => parseEnv({ ...BASE, JWT_ACCESS_SECRET: 'short' })).toThrow(
      'JWT_ACCESS_SECRET must contain at least 32 characters',
    );
    expect(() => parseEnv({ ...BASE, JWT_REFRESH_SECRET: 'short' })).toThrow(
      'JWT_REFRESH_SECRET must contain at least 32 characters',
    );
  });

  it('rejects invalid PORT values', () => {
    expect(() => parseEnv({ ...BASE, PORT: '0' })).toThrow(
      'PORT must be an integer between 1 and 65535',
    );
    expect(() => parseEnv({ ...BASE, PORT: '70000' })).toThrow(
      'PORT must be an integer between 1 and 65535',
    );
  });

  it('normalizes dev and prod NODE_ENV values and accepts local, uat, test', () => {
    expect(parseEnv({ ...BASE, NODE_ENV: 'dev' }).NODE_ENV).toBe('development');
    expect(parseEnv({ ...BASE, NODE_ENV: 'prod' }).NODE_ENV).toBe('production');
    expect(parseEnv({ ...BASE, NODE_ENV: 'local' }).NODE_ENV).toBe('local');
    expect(parseEnv({ ...BASE, NODE_ENV: 'uat' }).NODE_ENV).toBe('uat');
    expect(parseEnv({ ...BASE, NODE_ENV: 'test' }).NODE_ENV).toBe('test');
  });

  it('rejects unsupported NODE_ENV values', () => {
    expect(() => parseEnv({ ...BASE, NODE_ENV: 'staging' })).toThrow(
      'NODE_ENV must be one of: local, development, uat, production, test (received "staging")',
    );
  });

  it('applies defaults and preserves extra keys in validateEnvironment', () => {
    const result = validateEnvironment({ ...BASE, EXTRA_KEY: 'ok' });
    expect(result.NODE_ENV).toBe('local');
    expect(result.PORT).toBe(3000);
    expect(result.API_PREFIX).toBe('api/v1');
    expect(result.CORS_ORIGIN).toBe('http://localhost:5173');
    expect(result.JWT_ACCESS_EXPIRES_IN).toBe('15m');
    expect(result.JWT_REFRESH_EXPIRES_IN).toBe('30d');
    expect(result.EXTRA_KEY).toBe('ok');
  });

  it('resolves env file paths per environment', () => {
    expect(resolveEnvFilePaths('local')).toEqual(['.env.local', '.env.development', '.env']);
    expect(resolveEnvFilePaths('dev')).toEqual(['.env.development', '.env.local', '.env']);
    expect(resolveEnvFilePaths('development')).toEqual(['.env.development', '.env.local', '.env']);
    expect(resolveEnvFilePaths('uat')).toEqual(['.env.uat', '.env']);
    expect(resolveEnvFilePaths('production')).toEqual(['.env.production', '.env']);
  });
});
