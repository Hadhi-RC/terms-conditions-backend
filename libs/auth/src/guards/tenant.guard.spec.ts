import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import type { Reflector } from '@nestjs/core';
import { describe, expect, it, vi } from 'vitest';
import { ADMIN_ROLE } from '../../../core/src/db/index.js';
import { TENANT_HEADER } from '../auth.constants.js';
import type { AuthenticatedUser } from '../auth.types.js';
import { TenantGuard } from './tenant.guard.js';

function mockContext(
  user: AuthenticatedUser | undefined,
  opts: {
    path?: string;
    headers?: Record<string, string>;
    params?: Record<string, string>;
    query?: Record<string, string>;
  } = {},
): ExecutionContext {
  const request = {
    user,
    path: opts.path ?? '',
    headers: opts.headers ?? {},
    params: opts.params ?? {},
    query: opts.query ?? {},
    body: {},
  };
  return {
    getHandler: () => ({}),
    getClass: () => ({}),
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  } as unknown as ExecutionContext;
}

describe('TenantGuard', () => {
  const reflector = {
    getAllAndOverride: vi.fn().mockReturnValue(false),
  } as unknown as Reflector;
  const guard = new TenantGuard(reflector);

  const orgAdmin: AuthenticatedUser = {
    id: 2,
    name: 'Org Admin',
    email: 'org@example.com',
    role: ADMIN_ROLE.ORGANIZATION_ADMIN,
    mustChangePassword: false,
    tenantIds: ['T-001'],
    defaultTenantId: 'T-001',
  };

  const superAdmin: AuthenticatedUser = {
    ...orgAdmin,
    id: 1,
    role: ADMIN_ROLE.SUPER_ADMIN,
  };

  it('allows public routes without a user', () => {
    const publicReflector = {
      getAllAndOverride: vi.fn().mockReturnValue(true),
    } as unknown as Reflector;
    const publicGuard = new TenantGuard(publicReflector);
    expect(publicGuard.canActivate(mockContext(undefined))).toBe(true);
  });

  it('allows Super Admin for any tenant', () => {
    const ctx = mockContext(superAdmin, { params: { tenantId: 'T-999' } });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('allows Organization Admin for their own tenant', () => {
    const ctx = mockContext(orgAdmin, { headers: { [TENANT_HEADER]: 'T-001' } });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('throws ForbiddenException when Organization Admin targets another tenant', () => {
    const ctx = mockContext(orgAdmin, { query: { tenantId: 'T-999' } });
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });

  it('checks params.id on /tenants/:id routes', () => {
    const forbiddenCtx = mockContext(orgAdmin, {
      path: '/api/v1/tenants/T-999',
      params: { id: 'T-999' },
    });
    expect(() => guard.canActivate(forbiddenCtx)).toThrow(ForbiddenException);

    const allowedCtx = mockContext(orgAdmin, {
      path: '/api/v1/tenants/T-001',
      params: { id: 'T-001' },
    });
    expect(guard.canActivate(allowedCtx)).toBe(true);
  });
});
