import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { eq } from 'drizzle-orm';
import type { Request } from 'express';
import { EnvService } from '../../../core/src/config/env/index.js';
import { ADMIN_USER_STATUS, DbService, schema, type AdminRole } from '../../../core/src/db/index.js';
import {
  AUTH_ALLOW_MUST_CHANGE_PASSWORD_KEY,
  AUTH_ERRORS,
  AUTH_PUBLIC_KEY,
} from '../auth.constants.js';
import type { AuthenticatedUser, JwtAccessPayload } from '../auth.types.js';

export type AuthenticatedRequest = Request & { user: AuthenticatedUser };

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwtService: JwtService,
    private readonly envService: EnvService,
    private readonly dbService: DbService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(AUTH_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = this.extractBearerToken(request);
    if (!token) {
      throw new UnauthorizedException(AUTH_ERRORS.INVALID_TOKEN);
    }

    let payload: JwtAccessPayload;
    try {
      payload = await this.jwtService.verifyAsync<JwtAccessPayload>(token, {
        secret: this.envService.get('JWT_ACCESS_SECRET'),
      });
    } catch {
      throw new UnauthorizedException(AUTH_ERRORS.INVALID_TOKEN);
    }

    const [user] = await this.dbService.db
      .select({
        id: schema.adminUsers.id,
        name: schema.adminUsers.name,
        email: schema.adminUsers.email,
        role: schema.adminUsers.role,
        status: schema.adminUsers.status,
        mustChangePassword: schema.adminUsers.mustChangePassword,
      })
      .from(schema.adminUsers)
      .where(eq(schema.adminUsers.id, payload.sub))
      .limit(1);

    if (!user || user.status === ADMIN_USER_STATUS.INACTIVE) {
      throw new UnauthorizedException(AUTH_ERRORS.INVALID_TOKEN);
    }

    const tenantRows = await this.dbService.db
      .select({
        tenantId: schema.adminUserTenant.tenantId,
        isDefault: schema.adminUserTenant.isDefault,
      })
      .from(schema.adminUserTenant)
      .where(eq(schema.adminUserTenant.userId, user.id));

    const defaultTenant = tenantRows.find((t) => t.isDefault) ?? tenantRows[0];

    request.user = {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role as AdminRole,
      mustChangePassword: user.mustChangePassword,
      tenantIds: tenantRows.map((t) => t.tenantId),
      defaultTenantId: defaultTenant?.tenantId ?? null,
    };

    const allowMustChange = this.reflector.getAllAndOverride<boolean>(
      AUTH_ALLOW_MUST_CHANGE_PASSWORD_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (user.mustChangePassword && !allowMustChange) {
      throw new ForbiddenException(AUTH_ERRORS.PASSWORD_CHANGE_REQUIRED);
    }

    return true;
  }

  private extractBearerToken(request: Request): string | null {
    const authHeader = request.headers.authorization;
    if (!authHeader) return null;
    const [scheme, token] = authHeader.split(' ');
    if (scheme?.toLowerCase() !== 'bearer' || !token) return null;
    return token.trim();
  }
}
