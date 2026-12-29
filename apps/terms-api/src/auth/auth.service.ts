import { createHash, randomBytes } from 'node:crypto';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcrypt';
import { and, eq, gt, isNull } from 'drizzle-orm';
import {
  AUTH_ERRORS,
  BCRYPT_ROUNDS,
  REFRESH_TOKEN_BYTES,
  type JwtAccessPayload,
} from '../../../../libs/core/src/auth/index.js';
import { EnvService } from '../../../../libs/core/src/config/env/index.js';
import { DbService, schema, type AdminRole } from '../../../../libs/core/src/db/index.js';
import type { ChangePasswordDto } from './dto/change-password.dto.js';
import type { LoginDto } from './dto/login.dto.js';
import type { LogoutDto } from './dto/logout.dto.js';
import type { RefreshDto } from './dto/refresh.dto.js';

const DURATION_MS_MULTIPLIERS: Record<string, number> = {
  s: 1_000,
  m: 60_000,
  h: 3_600_000,
  d: 86_400_000,
};

function parseDurationMs(value: string, fallbackMs: number): number {
  const match = /^(\d+)([smhd])$/i.exec(value.trim());
  if (!match) return fallbackMs;
  const amount = Number(match[1]);
  const unit = match[2].toLowerCase();
  return amount * (DURATION_MS_MULTIPLIERS[unit] ?? fallbackMs);
}

function hashToken(rawToken: string): string {
  return createHash('sha256').update(rawToken).digest('hex');
}

@Injectable()
export class AuthService {
  constructor(
    private readonly dbService: DbService,
    private readonly jwtService: JwtService,
    private readonly envService: EnvService,
  ) {}

  async login(dto: LoginDto): Promise<{
    accessToken: string;
    refreshToken: string;
    mustChangePassword: boolean;
  }> {
    const email = dto.email.trim().toLowerCase();

    const [user] = await this.dbService.db
      .select({
        id: schema.adminUsers.id,
        email: schema.adminUsers.email,
        passwordHash: schema.adminUsers.passwordHash,
        role: schema.adminUsers.role,
        status: schema.adminUsers.status,
        mustChangePassword: schema.adminUsers.mustChangePassword,
      })
      .from(schema.adminUsers)
      .where(eq(schema.adminUsers.email, email))
      .limit(1);

    if (!user || user.status === 'DISABLED') {
      throw new UnauthorizedException(AUTH_ERRORS.INVALID_CREDENTIALS);
    }

    const passwordMatches = await bcrypt.compare(dto.password, user.passwordHash);
    if (!passwordMatches) {
      throw new UnauthorizedException(AUTH_ERRORS.INVALID_CREDENTIALS);
    }

    const accessToken = await this.signAccessToken({
      sub: user.id,
      email: user.email,
      role: user.role as AdminRole,
      mustChangePassword: user.mustChangePassword,
    });

    const refreshToken = await this.issueRefreshToken(user.id);

    return {
      accessToken,
      refreshToken,
      mustChangePassword: user.mustChangePassword,
    };
  }

  async refresh(dto: RefreshDto): Promise<{
    accessToken: string;
    refreshToken: string;
  }> {
    const incomingHash = hashToken(dto.refreshToken);
    const now = new Date();

    const [tokenRow] = await this.dbService.db
      .select({
        id: schema.refreshToken.id,
        userId: schema.refreshToken.userId,
        email: schema.adminUsers.email,
        role: schema.adminUsers.role,
        status: schema.adminUsers.status,
        mustChangePassword: schema.adminUsers.mustChangePassword,
      })
      .from(schema.refreshToken)
      .innerJoin(schema.adminUsers, eq(schema.refreshToken.userId, schema.adminUsers.id))
      .where(
        and(
          eq(schema.refreshToken.tokenHash, incomingHash),
          isNull(schema.refreshToken.revokedAt),
          gt(schema.refreshToken.expiresAt, now),
        ),
      )
      .limit(1);

    if (!tokenRow || tokenRow.status === 'DISABLED') {
      throw new UnauthorizedException(AUTH_ERRORS.INVALID_REFRESH_TOKEN);
    }

    const newRefreshToken = randomBytes(REFRESH_TOKEN_BYTES).toString('hex');
    const newRefreshHash = hashToken(newRefreshToken);
    const expiresAt = this.computeRefreshExpiry();

    await this.dbService.transaction(async (tx) => {
      await tx
        .update(schema.refreshToken)
        .set({ revokedAt: now })
        .where(eq(schema.refreshToken.id, tokenRow.id));

      await tx.insert(schema.refreshToken).values({
        userId: tokenRow.userId,
        tokenHash: newRefreshHash,
        expiresAt,
      });
    });

    const accessToken = await this.signAccessToken({
      sub: tokenRow.userId,
      email: tokenRow.email,
      role: tokenRow.role as AdminRole,
      mustChangePassword: tokenRow.mustChangePassword,
    });

    return {
      accessToken,
      refreshToken: newRefreshToken,
    };
  }

  async logout(userId: number, dto: LogoutDto): Promise<void> {
    const tokenHash = hashToken(dto.refreshToken);

    await this.dbService.db
      .update(schema.refreshToken)
      .set({ revokedAt: new Date() })
      .where(
        and(
          eq(schema.refreshToken.userId, userId),
          eq(schema.refreshToken.tokenHash, tokenHash),
          isNull(schema.refreshToken.revokedAt),
        ),
      );
  }

  async changePassword(userId: number, dto: ChangePasswordDto): Promise<void> {
    const [user] = await this.dbService.db
      .select({
        id: schema.adminUsers.id,
        passwordHash: schema.adminUsers.passwordHash,
      })
      .from(schema.adminUsers)
      .where(eq(schema.adminUsers.id, userId))
      .limit(1);

    if (!user) {
      throw new UnauthorizedException(AUTH_ERRORS.INVALID_TOKEN);
    }

    const currentMatches = await bcrypt.compare(dto.currentPassword, user.passwordHash);
    if (!currentMatches) {
      throw new UnauthorizedException(AUTH_ERRORS.INVALID_CURRENT_PASSWORD);
    }

    const newHash = await bcrypt.hash(dto.newPassword, BCRYPT_ROUNDS);
    await this.dbService.db
      .update(schema.adminUsers)
      .set({
        passwordHash: newHash,
        mustChangePassword: false,
      })
      .where(eq(schema.adminUsers.id, userId));
  }

  async me(userId: number): Promise<{
    id: number;
    name: string;
    email: string;
    role: string;
    mustChangePassword: boolean;
    tenants: Array<{ id: string; isDefault: boolean }>;
  }> {
    const [user] = await this.dbService.db
      .select({
        id: schema.adminUsers.id,
        name: schema.adminUsers.name,
        email: schema.adminUsers.email,
        role: schema.adminUsers.role,
        mustChangePassword: schema.adminUsers.mustChangePassword,
      })
      .from(schema.adminUsers)
      .where(eq(schema.adminUsers.id, userId))
      .limit(1);

    if (!user) {
      throw new UnauthorizedException(AUTH_ERRORS.INVALID_TOKEN);
    }

    const tenants = await this.dbService.db
      .select({
        id: schema.adminUserTenant.tenantId,
        isDefault: schema.adminUserTenant.isDefault,
      })
      .from(schema.adminUserTenant)
      .where(eq(schema.adminUserTenant.userId, userId));

    return {
      ...user,
      tenants,
    };
  }

  private async signAccessToken(payload: JwtAccessPayload): Promise<string> {
    return this.jwtService.signAsync(payload);
  }

  private async issueRefreshToken(userId: number): Promise<string> {
    const rawToken = randomBytes(REFRESH_TOKEN_BYTES).toString('hex');
    await this.dbService.db.insert(schema.refreshToken).values({
      userId,
      tokenHash: hashToken(rawToken),
      expiresAt: this.computeRefreshExpiry(),
    });
    return rawToken;
  }

  private computeRefreshExpiry(): Date {
    const rawDuration = this.envService.get('JWT_REFRESH_EXPIRES_IN');
    const ms = parseDurationMs(rawDuration, 30 * 86_400_000);
    return new Date(Date.now() + ms);
  }
}
