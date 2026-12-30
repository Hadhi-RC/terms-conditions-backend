import { randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { eq, inArray } from 'drizzle-orm';
import bcrypt from 'bcrypt';
import {
  DbService,
  schema,
  type AdminRole,
  type AdminUserStatus,
} from '../../core/src/db/index.js';
import { BCRYPT_ROUNDS } from '../../auth/src/auth.constants.js';
import type { UserResponse } from './dto/user-response.dto.js';

export const USER_PAGE_SIZE = 10;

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

  async findTenantIds(userIds: number[]): Promise<Map<number, string[]>> {
    if (userIds.length === 0) return new Map();
    const rows = await this.dbService.db
      .select()
      .from(schema.adminUserTenant)
      .where(inArray(schema.adminUserTenant.userId, userIds));
    const result = new Map<number, string[]>();
    for (const row of rows)
      result.set(row.userId, [...(result.get(row.userId) ?? []), row.tenantId]);
    return result;
  }

  async list(tenantId: string | undefined, page: number) {
    const offset = (page - 1) * USER_PAGE_SIZE;
    const userIds = tenantId
      ? (
          await this.dbService.db
            .select({ userId: schema.adminUserTenant.userId })
            .from(schema.adminUserTenant)
            .where(eq(schema.adminUserTenant.tenantId, tenantId))
        ).map((row) => row.userId)
      : undefined;
    const where = userIds
      ? userIds.length
        ? inArray(schema.adminUsers.id, userIds)
        : eq(schema.adminUsers.id, -1)
      : undefined;
    const [items, total] = await Promise.all([
      this.dbService.db
        .select()
        .from(schema.adminUsers)
        .where(where)
        .limit(USER_PAGE_SIZE)
        .offset(offset),
      this.dbService.db.$count(schema.adminUsers, where),
    ]);
    const tenantIds = await this.findTenantIds(items.map((item) => item.id));
    return {
      items: items.map((item) =>
        this.toResponse(item, tenantIds.get(item.id) ?? []),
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
    return {
      user: this.toResponse(user, input.tenantIds),
      temporaryPassword,
    };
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

  private toResponse(
    user: {
      id: number;
      name: string;
      email: string;
      role: string;
      status: string;
      createdAt: Date;
    },
    tenantIds: string[],
  ): UserResponse {
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role as AdminRole,
      status: user.status as AdminUserStatus,
      tenantIds,
      createdAt: user.createdAt,
    };
  }
}
