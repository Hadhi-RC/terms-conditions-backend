import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { ADMIN_ROLE } from '../../core/src/db/index.js';
import { TenantRepository, TENANT_PAGE_SIZE } from './tenant.repository.js';
import type {
  CreateTenantInput,
  TenantActor,
  TenantListQuery,
  TenantListResult,
  UpdateTenantInput,
} from './tenant.types.js';

@Injectable()
export class TenantService {
  constructor(private readonly tenantRepository: TenantRepository) {}

  async list(actor: TenantActor, query: TenantListQuery): Promise<TenantListResult<unknown>> {
    const page = Math.max(1, query.page);
    const scopeTenantIds = actor.role === ADMIN_ROLE.SUPER_ADMIN ? null : actor.tenantIds;
    const result = await this.tenantRepository.list(scopeTenantIds, query.search.trim(), page);
    return this.paginated(result.items, page, result.total);
  }

  async create(actor: TenantActor, input: CreateTenantInput) {
    if (actor.role !== ADMIN_ROLE.SUPER_ADMIN) {
      throw new ForbiddenException('Only Super Admin can register organizations');
    }

    const normalized = this.normalizeCreateInput(input);
    if (await this.tenantRepository.findByAccountId(normalized.accountId)) {
      throw new ConflictException('Organization account ID already exists');
    }

    const tenant = await this.tenantRepository.create(normalized);
    await this.tenantRepository.audit(actor, tenant.id, 'TENANT_CREATED', null, tenant);
    return tenant;
  }

  async get(actor: TenantActor, id: string) {
    await this.assertAccessible(actor, id);
    const tenant = await this.tenantRepository.findById(id);
    if (!tenant) throw new NotFoundException('Organization not found');
    return tenant;
  }

  async update(actor: TenantActor, id: string, input: UpdateTenantInput) {
    const before = await this.get(actor, id);
    if (actor.role === ADMIN_ROLE.ORGANIZATION_ADMIN && input.isActive !== undefined) {
      throw new ForbiddenException('Organization Admin cannot change organization active status');
    }

    const tenant = await this.tenantRepository.update(id, this.normalizeUpdateInput(input));
    await this.tenantRepository.audit(actor, id, 'TENANT_UPDATED', before, tenant);
    return tenant;
  }

  private async assertAccessible(actor: TenantActor, id: string): Promise<void> {
    if (actor.role !== ADMIN_ROLE.SUPER_ADMIN && !actor.tenantIds.includes(id)) {
      throw new ForbiddenException('Access to the requested organization is forbidden');
    }
  }

  private normalizeCreateInput(input: CreateTenantInput): CreateTenantInput {
    return {
      accountId: input.accountId.trim(),
      name: input.name.trim(),
      legalName: this.optionalText(input.legalName),
      type: this.optionalText(input.type),
      address: this.optionalText(input.address),
      logoPath: this.optionalText(input.logoPath),
      description: this.optionalText(input.description),
    };
  }

  private normalizeUpdateInput(input: UpdateTenantInput): UpdateTenantInput {
    return {
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.legalName !== undefined ? { legalName: this.optionalText(input.legalName) } : {}),
      ...(input.type !== undefined ? { type: this.optionalText(input.type) } : {}),
      ...(input.address !== undefined ? { address: this.optionalText(input.address) } : {}),
      ...(input.logoPath !== undefined ? { logoPath: this.optionalText(input.logoPath) } : {}),
      ...(input.description !== undefined ? { description: this.optionalText(input.description) } : {}),
      ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    };
  }

  private optionalText(value: string | undefined): string | undefined {
    const normalized = value?.trim();
    return normalized || undefined;
  }

  private paginated<T>(items: T[], page: number, total: number): TenantListResult<T> {
    const totalPages = Math.ceil(total / TENANT_PAGE_SIZE);
    return {
      items,
      pagination: {
        page,
        limit: TENANT_PAGE_SIZE,
        total,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
        nextPage: page < totalPages ? page + 1 : null,
        previousPage: page > 1 ? page - 1 : null,
      },
    };
  }
}
