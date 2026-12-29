import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { AUTH_ERRORS, TENANT_HEADER } from '../auth.constants.js';
import type { AuthenticatedRequest } from './jwt-auth.guard.js';

@Injectable()
export class TenantGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = request.user;
    if (!user) {
      throw new ForbiddenException(AUTH_ERRORS.TENANT_FORBIDDEN);
    }

    if (user.role === 'Super Admin') {
      return true;
    }

    const requestedTenantId = this.extractTenantId(request);
    if (!requestedTenantId) {
      return true;
    }

    if (user.role === 'Organization Admin' && !user.tenantIds.includes(requestedTenantId)) {
      throw new ForbiddenException(AUTH_ERRORS.TENANT_FORBIDDEN);
    }

    return true;
  }

  private extractTenantId(request: AuthenticatedRequest): string | undefined {
    const headerVal = request.headers[TENANT_HEADER];
    if (typeof headerVal === 'string' && headerVal.trim() !== '') {
      return headerVal.trim();
    }
    const paramTenant = request.params?.tenantId;
    if (typeof paramTenant === 'string' && paramTenant.trim() !== '') {
      return paramTenant.trim();
    }
    const queryTenant = request.query?.tenantId;
    if (typeof queryTenant === 'string' && queryTenant.trim() !== '') {
      return queryTenant.trim();
    }
    const body = request.body as Record<string, unknown> | undefined;
    if (body && typeof body.tenantId === 'string' && body.tenantId.trim() !== '') {
      return body.tenantId.trim();
    }
    return undefined;
  }
}
