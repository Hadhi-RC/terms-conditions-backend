import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import type { AuthenticatedUser } from '../auth.types.js';
import { TenantGuard } from './tenant.guard.js';

function mockContext(
  user: AuthenticatedUser | undefined,
  opts: { headers?: Record<string, string>; params?: Record<string, string>; query?: Record<string, string> } = {},
): ExecutionContext {
  const request = {
    user,
    headers: opts.headers ?? {},
    params: opts.params ?? {},
    query: opts.query ?? {},
    body: {},
  };
  return {
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  } as unknown as ExecutionContext;
}

describe('TenantGuard', () => {
  const guard = new TenantGuard();

  const orgAdmin: AuthenticatedUser = {
    id: 2,
    name: 'Org Admin',
    email: 'org@example.com',
    role: 'Organization Admin',
    mustChangePassword: false,
    tenantIds: ['T-001'],
    defaultTenantId: 'T-001',
  };

  const superAdmin: AuthenticatedUser = {
    ...orgAdmin,
    id: 1,
    role: 'Super Admin',
  };

  it('allows Super Admin for any tenant', () => {
    const ctx = mockContext(superAdmin, { params: { tenantId: 'T-999' } });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('allows Organization Admin for their own tenant', () => {
    const ctx = mockContext(orgAdmin, { headers: { 'x-tenant-id': 'T-001' } });
    expect(guard.canActivate(ctx)).toBe(true);
  });

  it('throws ForbiddenException when Organization Admin targets another tenant', () => {
    const ctx = mockContext(orgAdmin, { query: { tenantId: 'T-999' } });
    expect(() => guard.canActivate(ctx)).toThrow(ForbiddenException);
  });
});
