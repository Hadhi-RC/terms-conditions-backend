import { ForbiddenException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { AuthenticatedUser } from '../../auth/src/index.js';
import type { TenantRepository } from './tenant.repository.js';
import { TenantService } from './tenant.service.js';

function actor(role: AuthenticatedUser['role']): AuthenticatedUser {
  return {
    id: 1,
    name: 'Asha Admin',
    email: 'asha@example.com',
    role,
    mustChangePassword: false,
    tenantIds: ['tenant-1'],
    defaultTenantId: 'tenant-1',
  };
}

describe('TenantService', () => {
  it('creates an organization for a Super Admin and writes an audit event', async () => {
    const repository = {
      findByAccountId: vi.fn().mockResolvedValue(undefined),
      create: vi.fn().mockResolvedValue({ id: 'tenant-created', isActive: true }),
      audit: vi.fn().mockResolvedValue(undefined),
    };
    const service = new TenantService(repository as unknown as TenantRepository);

    const result = await service.create(actor('Super Admin'), {
      accountId: ' demo-org ',
      name: ' Demo Organization ',
    });

    expect(result).toEqual({ id: 'tenant-created', isActive: true });
    expect(repository.create).toHaveBeenCalledWith({
      accountId: 'demo-org',
      name: 'Demo Organization',
      legalName: undefined,
      type: undefined,
      address: undefined,
      logoPath: undefined,
      description: undefined,
    });
    expect(repository.audit).toHaveBeenCalledWith(
      actor('Super Admin'),
      'tenant-created',
      'TENANT_CREATED',
      null,
      { id: 'tenant-created', isActive: true },
    );
  });

  it('rejects organization creation by an Organization Admin', async () => {
    const repository = { findByAccountId: vi.fn(), create: vi.fn() };
    const service = new TenantService(repository as unknown as TenantRepository);

    await expect(
      service.create(actor('Organization Admin'), {
        accountId: 'new-org',
        name: 'New Organization',
      }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(repository.findByAccountId).not.toHaveBeenCalled();
  });

  it('prevents an Organization Admin from changing organization active status', async () => {
    const repository = {
      findById: vi.fn().mockResolvedValue({ id: 'tenant-1', isActive: true }),
      update: vi.fn(),
    };
    const service = new TenantService(repository as unknown as TenantRepository);

    await expect(
      service.update(actor('Organization Admin'), 'tenant-1', { isActive: false }),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(repository.update).not.toHaveBeenCalled();
  });
});
