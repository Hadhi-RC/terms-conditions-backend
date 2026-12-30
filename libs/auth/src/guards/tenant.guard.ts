import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ADMIN_ROLE } from '../../../core/src/db/index.js';
import { AUTH_ERRORS, AUTH_PUBLIC_KEY, TENANT_HEADER } from '../auth.constants.js';
import type { AuthenticatedRequest } from './jwt-auth.guard.js';

@Injectable()
export class TenantGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const isPublic = this.reflector.getAllAndOverride<boolean>(AUTH_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) {
      return true;
    }

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = request.user;
    if (!user) {
      throw new ForbiddenException(AUTH_ERRORS.TENANT_FORBIDDEN);
    }

    if (user.role === ADMIN_ROLE.SUPER_ADMIN) {
      return true;
    }

    const requestedTenantId = this.extractTenantId(request);
    if (!requestedTenantId) {
      return true;
    }

    if (
      user.role === ADMIN_ROLE.ORGANIZATION_ADMIN &&
      !user.tenantIds.includes(requestedTenantId)
    ) {
      throw new ForbiddenException(AUTH_ERRORS.TENANT_FORBIDDEN);
    }

    return true;
  }

  private extractTenantId(request: AuthenticatedRequest): string | undefined {
    const body = request.body as Record<string, unknown> | undefined;
    const isTenantRoute = /\/tenants\/[^/]+/.test(request.path ?? request.url ?? '');
    const candidates = [
      request.headers[TENANT_HEADER],
      request.params?.tenantId,
      isTenantRoute ? request.params?.id : undefined,
      request.query?.tenantId,
      body?.tenantId,
    ];

    for (const candidate of candidates) {
      if (typeof candidate === 'string') {
        const trimmed = candidate.trim();
        if (trimmed !== '') return trimmed;
      }
    }

    return undefined;
  }
}
