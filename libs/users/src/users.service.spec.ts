import { ForbiddenException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import type { AuthenticatedUser } from '../../auth/src/index.js';
import { UsersService } from './users.service.js';

function actor(
  role: AuthenticatedUser['role'] = 'Super Admin',
): AuthenticatedUser {
  return {
    id: 1,
    name: 'Platform Admin',
    email: 'admin@example.com',
    role,
    mustChangePassword: false,
    tenantIds: ['tenant-1', 'tenant-2'],
    defaultTenantId: 'tenant-1',
  };
}

function service(
  repository: Record<string, unknown>,
  db: Record<string, unknown> = {},
) {
  return new UsersService(
    repository as never,
    { db } as never,
    { send: vi.fn() } as never,
    {
      getArbitrary: vi.fn().mockReturnValue('http://localhost:5173/login'),
    } as never,
  );
}

describe('UsersService', () => {
  it('returns a user with organization names from the detail repository', async () => {
    const expected = {
      id: 2,
      name: 'Ravi',
      email: 'ravi@example.com',
      role: 'Organization Admin',
      status: 'INVITED',
      tenantIds: ['tenant-1'],
      organizations: [{ id: 'tenant-1', name: 'Example Organization' }],
    };
    const result = await service({
      findById: vi.fn().mockResolvedValue(expected),
    }).get(actor(), 2);
    expect(result).toEqual(expected);
  });

  it('prevents an administrator from disabling their own account', async () => {
    const existing = {
      id: 1,
      name: 'Platform Admin',
      email: 'admin@example.com',
      role: 'Super Admin',
      status: 'ACTIVE',
      tenantIds: ['tenant-1'],
      organizations: [{ id: 'tenant-1', name: 'Example Organization' }],
    };
    const users = service({ findById: vi.fn().mockResolvedValue(existing) });
    await expect(
      users.update(actor(), 1, { status: 'INACTIVE' }),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('creates a user without sending email and returns the temporary password once', async () => {
    const db = {
      select: () => ({
        from: () => ({ where: () => Promise.resolve([{ id: 'tenant-1' }]) }),
      }),
    };
    const repository = {
      findByEmail: vi.fn().mockResolvedValue(undefined),
      createInvite: vi
        .fn()
        .mockResolvedValue({
          user: {
            id: 2,
            name: 'Ravi',
            email: 'ravi@example.com',
            status: 'INVITED',
          },
          temporaryPassword: 'temporary-password',
        }),
    };
    const users = service(repository, db);
    const result = await users.invite(actor(), {
      name: ' Ravi ',
      email: 'Ravi@Example.com',
      role: 'Organization Admin',
      tenantIds: ['tenant-1'],
      sendInviteLink: false,
    });
    expect(result).toEqual({
      id: 2,
      status: 'INVITED',
      inviteSent: false,
      temporaryPassword: 'temporary-password',
    });
    expect(repository.createInvite).toHaveBeenCalledWith({
      name: 'Ravi',
      email: 'ravi@example.com',
      role: 'Organization Admin',
      tenantIds: ['tenant-1'],
    });
  });
});
