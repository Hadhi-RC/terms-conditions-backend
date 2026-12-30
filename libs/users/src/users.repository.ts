import { randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { and, eq, ilike, inArray, or, type SQL } from 'drizzle-orm';
import bcrypt from 'bcrypt';
import {
  DbService,
  schema,
  type AdminRole,
  type AdminUserStatus,
} from '../../core/src/db/index.js';
import { BCRYPT_ROUNDS } from '../../auth/src/auth.constants.js';
import type {
  OrganizationAccess,
  UserResponse,
} from './dto/user-response.dto.js';

export const USER_PAGE_SIZE = 10;

export interface UserListFilters {
  tenantIds?: string[];
  search?: string;
  role?: AdminRole;
  status?: AdminUserStatus;
}

@Injectable()
export class UsersRepository {
  constructor(private readonly dbService: DbService) {}

  async findByEmail(email: string) {
    const [user] = await this.dbService.db
      .select()
      .from(schema.adminUsers)
      .where(eq(schema.adminUsers.email, email))
      .limit(1);
    return user;
  }

  async findById(userId: number) {
    const [user] = await this.dbService.db
      .select()
      .from(schema.adminUsers)
      .where(eq(schema.adminUsers.id, userId))
      .limit(1);
    if (!user) return null;
    const organizations = await this.findOrganizations([userId]);
    return this.toResponse(user, organizations.get(userId) ?? []);
  }

  async findOrganizations(
    userIds: number[],
  ): Promise<Map<number, OrganizationAccess[]>> {
    if (userIds.length === 0) return new Map();
    const rows = await this.dbService.db
      .select({
        userId: schema.adminUserTenant.userId,
        id: schema.tenants.id,
        name: schema.tenants.name,
      })
      .from(schema.adminUserTenant)
      .innerJoin(
        schema.tenants,
        eq(schema.adminUserTenant.tenantId, schema.tenants.id),
      )
      .where(inArray(schema.adminUserTenant.userId, userIds));
    const result = new Map<number, OrganizationAccess[]>();
    for (const row of rows)
      result.set(row.userId, [
        ...(result.get(row.userId) ?? []),
        { id: row.id, name: row.name },
      ]);
    return result;
  }

  async findTenantIds(userIds: number[]): Promise<Map<number, string[]>> {
    const organizations = await this.findOrganizations(userIds);
    return new Map(
      [...organizations.entries()].map(([userId, items]) => [
        userId,
        items.map((item) => item.id),
      ]),
    );
  }

  async list(filters: UserListFilters, page: number) {
    const offset = (page - 1) * USER_PAGE_SIZE;
    const scopedUserIds = filters.tenantIds?.length
      ? (
          await this.dbService.db
            .select({ userId: schema.adminUserTenant.userId })
            .from(schema.adminUserTenant)
            .where(inArray(schema.adminUserTenant.tenantId, filters.tenantIds))
        ).map((row) => row.userId)
      : filters.tenantIds
        ? []
        : undefined;
    const conditions: SQL[] = [];
    if (scopedUserIds)
      conditions.push(
        scopedUserIds.length
          ? inArray(schema.adminUsers.id, scopedUserIds)
          : eq(schema.adminUsers.id, -1),
      );
    if (filters.search?.trim()) {
      const search = `%${filters.search.trim()}%`;
      conditions.push(
        or(
          ilike(schema.adminUsers.name, search),
          ilike(schema.adminUsers.email, search),
        )!,
      );
    }
    if (filters.role) conditions.push(eq(schema.adminUsers.role, filters.role));
    if (filters.status)
      conditions.push(eq(schema.adminUsers.status, filters.status));
    const where = conditions.length ? and(...conditions) : undefined;
    const [items, total] = await Promise.all([
      this.dbService.db
        .select()
        .from(schema.adminUsers)
        .where(where)
        .limit(USER_PAGE_SIZE)
        .offset(offset),
      this.dbService.db.$count(schema.adminUsers, where),
    ]);
    const organizations = await this.findOrganizations(
      items.map((item) => item.id),
    );
    return {
      items: items.map((item) =>
        this.toResponse(item, organizations.get(item.id) ?? []),
      ),
      total,
    };
  }

  async createInvite(input: {
    name: string;
    email: string;
    role: AdminRole;
    tenantIds: string[];
  }) {
    const temporaryPassword = randomBytes(9).toString('base64url');
    const passwordHash = await bcrypt.hash(temporaryPassword, BCRYPT_ROUNDS);
    const user = await this.dbService.transaction(async (tx) => {
      const [created] = await tx
        .insert(schema.adminUsers)
        .values({
          name: input.name,
          email: input.email,
          passwordHash,
          role: input.role,
          status: 'INVITED',
          mustChangePassword: true,
        })
        .returning();
      await tx.insert(schema.adminUserTenant).values(
        input.tenantIds.map((tenantId, index) => ({
          userId: created.id,
          tenantId,
          isDefault: index === 0,
        })),
      );
      return created;
    });
    return { user, temporaryPassword };
  }

  async resetTemporaryPassword(userId: number) {
    const temporaryPassword = randomBytes(9).toString('base64url');
    const passwordHash = await bcrypt.hash(temporaryPassword, BCRYPT_ROUNDS);
    const [user] = await this.dbService.db
      .update(schema.adminUsers)
      .set({ passwordHash, mustChangePassword: true, status: 'INVITED' })
      .where(eq(schema.adminUsers.id, userId))
      .returning();
    return user ? { user, temporaryPassword } : null;
  }

  async updateUser(
    userId: number,
    input: {
      name?: string;
      email?: string;
      role?: AdminRole;
      status?: AdminUserStatus;
      tenantIds?: string[];
    },
  ) {
    const user = await this.dbService.transaction(async (tx) => {
      const [updated] = await tx
        .update(schema.adminUsers)
        .set({
          ...(input.name !== undefined ? { name: input.name } : {}),
          ...(input.email !== undefined ? { email: input.email } : {}),
          ...(input.role !== undefined ? { role: input.role } : {}),
          ...(input.status !== undefined ? { status: input.status } : {}),
        })
        .where(eq(schema.adminUsers.id, userId))
        .returning();
      if (!updated) return null;
      if (input.tenantIds !== undefined) {
        await tx
          .delete(schema.adminUserTenant)
          .where(eq(schema.adminUserTenant.userId, userId));
        await tx.insert(schema.adminUserTenant).values(
          input.tenantIds.map((tenantId, index) => ({
            userId,
            tenantId,
            isDefault: index === 0,
          })),
        );
      }
      return updated;
    });
    return user ? this.findById(userId) : null;
  }

  private toResponse(
    user: {
      id: number;
      name: string;
      email: string;
      role: string;
      status: string;
      createdAt: Date;
    },
    organizations: OrganizationAccess[],
  ): UserResponse {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role as AdminRole,
      status: user.status as AdminUserStatus,
      tenantIds: organizations.map((item) => item.id),
      organizations,
      createdAt: user.createdAt,
    };
  }
}
