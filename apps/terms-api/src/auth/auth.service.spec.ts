import { UnauthorizedException } from '@nestjs/common';
import type { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcrypt';
import { describe, expect, it, vi } from 'vitest';
import { AUTH_ERRORS, AUTH_MESSAGES } from '../../../../libs/core/src/auth/index.js';
import type { EnvService } from '../../../../libs/core/src/config/env/index.js';
import type { DbService } from '../../../../libs/core/src/db/index.js';
import { AuthService } from './auth.service.js';

function createDbMock(rows: unknown[], updatedRows: unknown[] = []) {
  const limit = vi.fn().mockResolvedValue(rows);
  const where = vi.fn().mockReturnValue({ limit });
  const innerJoin = vi.fn().mockReturnValue({ where });
  const from = vi.fn().mockReturnValue({ where, innerJoin });
  const select = vi.fn().mockReturnValue({ from });

  const values = vi.fn().mockResolvedValue(undefined);
  const insert = vi.fn().mockReturnValue({ values });

  const returning = vi.fn().mockResolvedValue(updatedRows);
  const updateWhere = vi.fn().mockReturnValue({ returning });
  const set = vi.fn().mockReturnValue({ where: updateWhere });
  const update = vi.fn().mockReturnValue({ set });

  const tx = { insert, update };
  const transaction = vi.fn(async (fn: (t: typeof tx) => Promise<void>) => fn(tx));

  return {
    db: { select, insert, update },
    transaction,
    mocks: { select, insert, update, set, updateWhere, returning },
  };
}

describe('AuthService', () => {
  const jwtService = {
    signAsync: vi.fn().mockResolvedValue('signed.jwt.token'),
  } as unknown as JwtService;

  const envService = {
    get: vi.fn().mockReturnValue('30d'),
  } as unknown as EnvService;

  it('rejects unknown email with generic invalid credentials error', async () => {
    const dbMock = createDbMock([]);
    const service = new AuthService(dbMock as unknown as DbService, jwtService, envService);

    await expect(service.login({ email: 'missing@example.com', password: 'secret' })).rejects.toThrow(
      new UnauthorizedException(AUTH_ERRORS.INVALID_CREDENTIALS),
    );
  });

  it('rejects disabled user with generic invalid credentials error', async () => {
    const hash = await bcrypt.hash('CorrectPass123!', 4);
    const dbMock = createDbMock([
      {
        id: 1,
        email: 'disabled@example.com',
        passwordHash: hash,
        role: 'Super Admin',
        status: 'DISABLED',
        mustChangePassword: false,
      },
    ]);
    const service = new AuthService(dbMock as unknown as DbService, jwtService, envService);

    await expect(
      service.login({ email: 'disabled@example.com', password: 'CorrectPass123!' }),
    ).rejects.toThrow(new UnauthorizedException(AUTH_ERRORS.INVALID_CREDENTIALS));
  });

  it('returns accessToken, refreshToken, and mustChangePassword on valid login', async () => {
    const hash = await bcrypt.hash('CorrectPass123!', 4);
    const dbMock = createDbMock([
      {
        id: 1,
        email: 'admin@example.com',
        passwordHash: hash,
        role: 'Super Admin',
        status: 'ACTIVE',
        mustChangePassword: true,
      },
    ]);
    const service = new AuthService(dbMock as unknown as DbService, jwtService, envService);

    const result = await service.login({
      email: 'Admin@Example.com',
      password: 'CorrectPass123!',
    });

    expect(result.accessToken).toBe('signed.jwt.token');
    expect(result.refreshToken).toMatch(/^[0-9a-f]{96}$/);
    expect(result.mustChangePassword).toBe(true);
    expect(dbMock.mocks.insert).toHaveBeenCalledTimes(1);
  });

  it('rejects invalid or revoked refresh token', async () => {
    const dbMock = createDbMock([]);
    const service = new AuthService(dbMock as unknown as DbService, jwtService, envService);

    await expect(service.refresh({ refreshToken: 'bad-token' })).rejects.toThrow(
      new UnauthorizedException(AUTH_ERRORS.INVALID_REFRESH_TOKEN),
    );
  });

  it('rotates refresh token and returns new accessToken on valid refresh', async () => {
    const dbMock = createDbMock([
      {
        id: 10,
        userId: 1,
        email: 'admin@example.com',
        role: 'Super Admin',
        status: 'ACTIVE',
        mustChangePassword: false,
      },
    ]);
    const service = new AuthService(dbMock as unknown as DbService, jwtService, envService);

    const result = await service.refresh({ refreshToken: 'valid-token' });

    expect(result.accessToken).toBe('signed.jwt.token');
    expect(result.refreshToken).toMatch(/^[0-9a-f]{96}$/);
    expect(dbMock.transaction).toHaveBeenCalledTimes(1);
  });

  it('updates password hash and clears mustChangePassword on changePassword', async () => {
    const hash = await bcrypt.hash('OldPass123!', 4);
    const dbMock = createDbMock([{ id: 1, passwordHash: hash }]);
    const service = new AuthService(dbMock as unknown as DbService, jwtService, envService);

    await service.changePassword(1, {
      currentPassword: 'OldPass123!',
      newPassword: 'NewStrongPass123!',
    });

    expect(dbMock.mocks.update).toHaveBeenCalledTimes(1);
    expect(dbMock.mocks.set).toHaveBeenCalledWith(
      expect.objectContaining({
        mustChangePassword: false,
      }),
    );
  });

  it('revokes an active refresh token on logout', async () => {
    const dbMock = createDbMock([], [{ id: 10 }]);
    const service = new AuthService(dbMock as unknown as DbService, jwtService, envService);

    const result = await service.logout(1, { refreshToken: 'active-token' });

    expect(result).toEqual({ message: AUTH_MESSAGES.LOGGED_OUT });
    expect(dbMock.mocks.update).toHaveBeenCalledTimes(1);
    expect(dbMock.mocks.select).not.toHaveBeenCalled();
  });

  it('throws already logged out when refresh token was already revoked', async () => {
    const dbMock = createDbMock([{ revokedAt: new Date() }], []);
    const service = new AuthService(dbMock as unknown as DbService, jwtService, envService);

    await expect(service.logout(1, { refreshToken: 'revoked-token' })).rejects.toThrow(
      new UnauthorizedException(AUTH_ERRORS.ALREADY_LOGGED_OUT),
    );
  });

  it('throws invalid refresh token when logout token does not exist for user', async () => {
    const dbMock = createDbMock([], []);
    const service = new AuthService(dbMock as unknown as DbService, jwtService, envService);

    await expect(service.logout(1, { refreshToken: 'unknown-token' })).rejects.toThrow(
      new UnauthorizedException(AUTH_ERRORS.INVALID_REFRESH_TOKEN),
    );
  });
});
