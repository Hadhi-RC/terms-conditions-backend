import { randomBytes } from 'node:crypto';
import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcrypt';
import { and, eq, gt, isNull } from 'drizzle-orm';
import {
  AUTH_ERRORS,
  AUTH_MESSAGES,
  BCRYPT_ROUNDS,
  REFRESH_TOKEN_BYTES,
} from './auth.constants.js';
import type { JwtAccessPayload } from './auth.types.js';
import { EnvService } from '../../core/src/config/env/index.js';
import {
  ADMIN_USER_STATUS,
  DbService,
  schema,
  type AdminRole,
} from '../../core/src/db/index.js';
import {
  DEFAULT_REFRESH_EXPIRY_MS,
  hashToken,
  parseDurationMs,
} from '../../core/src/utils/index.js';
import type {
  LoginResponseDto,
  MeResponseDto,
  RefreshResponseDto,
} from './dto/auth-response.dto.js';
import type { ChangePasswordDto } from './dto/change-password.dto.js';
import type { LoginDto } from './dto/login.dto.js';
import type { LogoutDto } from './dto/logout.dto.js';
import type { RefreshDto } from './dto/refresh.dto.js';

interface AuthUserRecord {
  id: number;
  email: string;
  role: string;
  status: string;
  mustChangePassword: boolean;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly dbService: DbService,
    private readonly jwtService: JwtService,
    private readonly envService: EnvService,
  ) {}

  async login(dto: LoginDto): Promise<LoginResponseDto> {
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

    if (!user) {
      throw new UnauthorizedException(AUTH_ERRORS.INVALID_CREDENTIALS);
    }

    const passwordMatches = await bcrypt.compare(
      dto.password,
      user.passwordHash,
    );
    if (!passwordMatches) {
      throw new UnauthorizedException(AUTH_ERRORS.INVALID_CREDENTIALS);
    }

    this.assertUserActive(user);

    if (user.status === ADMIN_USER_STATUS.INVITED) {
      await this.dbService.db
        .update(schema.adminUsers)
        .set({ status: ADMIN_USER_STATUS.ACTIVE })
        .where(eq(schema.adminUsers.id, user.id));
      user.status = ADMIN_USER_STATUS.ACTIVE;
    }

    const accessToken = await this.signAccessToken(user);
    const refreshToken = await this.issueRefreshToken(user.id);

    return {
      accessToken,
      refreshToken,
      mustChangePassword: user.mustChangePassword,
    };
  }

  async refresh(dto: RefreshDto): Promise<RefreshResponseDto> {
    const incomingHash = hashToken(dto.refreshToken);
    const now = new Date();

    const [tokenRow] = await this.dbService.db
      .select({
        tokenId: schema.refreshToken.id,
        id: schema.refreshToken.userId,
        email: schema.adminUsers.email,
        role: schema.adminUsers.role,
        status: schema.adminUsers.status,
        mustChangePassword: schema.adminUsers.mustChangePassword,
      })
      .from(schema.refreshToken)
      .innerJoin(
        schema.adminUsers,
        eq(schema.refreshToken.userId, schema.adminUsers.id),
      )
      .where(
        and(
          eq(schema.refreshToken.tokenHash, incomingHash),
          isNull(schema.refreshToken.revokedAt),
          gt(schema.refreshToken.expiresAt, now),
        ),
      )
      .limit(1);

    if (!tokenRow) {
      throw new UnauthorizedException(AUTH_ERRORS.INVALID_REFRESH_TOKEN);
    }

    this.assertUserActive(tokenRow, AUTH_ERRORS.INVALID_REFRESH_TOKEN);

    const newRefreshToken = randomBytes(REFRESH_TOKEN_BYTES).toString('hex');
    const newRefreshHash = hashToken(newRefreshToken);
    const expiresAt = this.computeRefreshExpiry();

    await this.dbService.transaction(async (tx) => {
      await tx
        .update(schema.refreshToken)
        .set({ revokedAt: now })
        .where(eq(schema.refreshToken.id, tokenRow.tokenId));

      await tx.insert(schema.refreshToken).values({
        userId: tokenRow.id,
        tokenHash: newRefreshHash,
        expiresAt,
      });
    });

    const accessToken = await this.signAccessToken(tokenRow);

    return {
      accessToken,
      refreshToken: newRefreshToken,
    };
  }

  async logout(userId: number, dto: LogoutDto): Promise<{ message: string }> {
    const tokenHash = hashToken(dto.refreshToken);

    const [revoked] = await this.dbService.db
      .update(schema.refreshToken)
      .set({ revokedAt: new Date() })
      .where(
        and(
          eq(schema.refreshToken.userId, userId),
          eq(schema.refreshToken.tokenHash, tokenHash),
          isNull(schema.refreshToken.revokedAt),
        ),
      )
      .returning({ id: schema.refreshToken.id });

    if (!revoked) {
      const [existing] = await this.dbService.db
        .select({ revokedAt: schema.refreshToken.revokedAt })
        .from(schema.refreshToken)
        .where(
          and(
            eq(schema.refreshToken.userId, userId),
            eq(schema.refreshToken.tokenHash, tokenHash),
          ),
        )
        .limit(1);

      if (existing?.revokedAt) {
        throw new UnauthorizedException(AUTH_ERRORS.ALREADY_LOGGED_OUT);
      }

      throw new UnauthorizedException(AUTH_ERRORS.INVALID_REFRESH_TOKEN);
    }

    return { message: AUTH_MESSAGES.LOGGED_OUT };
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

    const currentMatches = await bcrypt.compare(
      dto.currentPassword,
      user.passwordHash,
    );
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

  async me(userId: number): Promise<MeResponseDto> {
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

  private assertUserActive(
    user: AuthUserRecord,
    errorMessage: string = AUTH_ERRORS.INVALID_CREDENTIALS,
  ): void {
    if (user.status === ADMIN_USER_STATUS.DISABLED) {
      throw new UnauthorizedException(errorMessage);
    }
  }

  private async signAccessToken(user: AuthUserRecord): Promise<string> {
    const payload: JwtAccessPayload = {
      sub: user.id,
      email: user.email,
      role: user.role as AdminRole,
      mustChangePassword: user.mustChangePassword,
    };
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
    const ms = parseDurationMs(rawDuration, DEFAULT_REFRESH_EXPIRY_MS);
    return new Date(Date.now() + ms);
  }
}
