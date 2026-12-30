import { randomBytes } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { and, count, eq, ilike, inArray, type SQL } from 'drizzle-orm';
import { DbService, schema } from '../../core/src/db/index.js';
import type { CreateTenantInput, UpdateTenantInput } from './tenant.types.js';

export const TENANT_PAGE_SIZE = 10;

@Injectable()
export class TenantRepository {
  constructor(private readonly dbService: DbService) {}

  async list(scopeTenantIds: string[] | null, search: string, page: number) {
    const filters: SQL[] = [];
    if (search) filters.push(ilike(schema.tenants.name, `%${search}%`));
    if (scopeTenantIds !== null) {
      if (scopeTenantIds.length === 0) return { items: [], total: 0 };
      filters.push(inArray(schema.tenants.id, scopeTenantIds));
    }

    const where = filters.length > 0 ? and(...filters) : undefined;
    const offset = (page - 1) * TENANT_PAGE_SIZE;
    const [items, totalRows] = await Promise.all([
      this.dbService.db
        .select()
        .from(schema.tenants)
        .where(where)
        .limit(TENANT_PAGE_SIZE)
        .offset(offset),
      this.dbService.db.select({ value: count() }).from(schema.tenants).where(where),
    ]);

    return { items, total: Number(totalRows[0]?.value ?? 0) };
  }

  async findById(id: string) {
    const [tenant] = await this.dbService.db.select().from(schema.tenants).where(eq(schema.tenants.id, id)).limit(1);
    return tenant;
  }

  async create(input: CreateTenantInput) {
    const accountId = this.generateAccountId(input.name);
    const [tenant] = await this.dbService.db
      .insert(schema.tenants)
      .values({
        id: randomBytes(19).toString('base64url'),
        accountId,
        name: input.name,
        legalName: input.legalName,
        address: input.address,
        logoPath: input.logoPath,
        description: input.description,
      })
      .returning({ id: schema.tenants.id, isActive: schema.tenants.isActive });
    return tenant;
  }

  private generateAccountId(name: string): string {
    const slug = name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48) || 'organization';
    return `${slug}-${randomBytes(4).toString('hex')}`;
  }

  async update(id: string, input: UpdateTenantInput) {
    const [tenant] = await this.dbService.db
      .update(schema.tenants)
      .set({ ...input, updatedAt: new Date() })
      .where(eq(schema.tenants.id, id))
      .returning({ id: schema.tenants.id, isActive: schema.tenants.isActive });
    return tenant;
  }

  async audit(
    actor: { id: number; name: string },
    tenantId: string,
    eventType: string,
    previousState: unknown,
    newState: unknown,
  ): Promise<void> {
    await this.dbService.db.insert(schema.auditLog).values({
      tenantId,
      actorId: actor.id,
      actorLabel: actor.name,
      eventType,
      entityType: 'TENANT',
      entityId: tenantId,
      previousState: (previousState ?? null) as Record<string, unknown> | null,
      newState: (newState ?? null) as Record<string, unknown> | null,
    });
  }
}
