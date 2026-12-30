import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { and, eq, inArray } from 'drizzle-orm';
import {
  ADMIN_ROLE,
  DbService,
  schema,
  type AdminRole,
  type AdminUserStatus,
} from '../../core/src/db/index.js';
import { EmailService } from '../../core/src/email/index.js';
import { EnvService } from '../../core/src/config/env/index.js';
import type { AuthenticatedUser } from '../../auth/src/index.js';
import type { InviteUserDto } from './dto/invite-user.dto.js';
import type { UpdateUserDto } from './dto/update-user.dto.js';
import type { UserListQueryDto } from './dto/user-list-query.dto.js';
import { UsersRepository, USER_PAGE_SIZE } from './users.repository.js';

@Injectable()
export class UsersService {
  constructor(
    private readonly repository: UsersRepository,
    private readonly dbService: DbService,
    private readonly emailService: EmailService,
    private readonly envService: EnvService,
  ) {}

  async list(actor: AuthenticatedUser, query: UserListQueryDto) {
    const currentPage = Math.max(1, query.page ?? 1);
    const tenantIds = this.resolveTenantScope(actor, query.tenantId);
    const result = await this.repository.list(
      {
        tenantIds,
        search: query.search,
        role: query.role,
        status: query.status,
      },
      currentPage,
    );
    const totalPages = Math.ceil(result.total / USER_PAGE_SIZE);
    return {
      items: result.items,
      pagination: {
        page: currentPage,
        limit: USER_PAGE_SIZE,
        total: result.total,
        totalPages,
        hasNextPage: currentPage < totalPages,
        hasPreviousPage: currentPage > 1,
        nextPage: currentPage < totalPages ? currentPage + 1 : null,
        previousPage: currentPage > 1 ? currentPage - 1 : null,
      },
    };
  }

  async get(actor: AuthenticatedUser, userId: number) {
    const user = await this.repository.findById(userId);
    if (!user) throw new NotFoundException('User not found');
    this.assertTargetScope(actor, user.tenantIds);
    return user;
  }

  async invite(actor: AuthenticatedUser, dto: InviteUserDto) {
    this.assertUserManager(actor);
    const tenantIds = this.normalizeTenantIds(dto.tenantIds);
    await this.assertActiveTenantAccess(actor, tenantIds);
    const email = dto.email.trim().toLowerCase();
    if (await this.repository.findByEmail(email))
      throw new ConflictException('A user with this email already exists');
    const result = await this.repository.createInvite({
      name: dto.name.trim(),
      email,
      role: dto.role,
      tenantIds,
    });
    const sendInviteLink = dto.sendInviteLink !== false;
    if (sendInviteLink)
      await this.sendInvitationEmail(
        result.user.name,
        email,
        result.temporaryPassword,
      );
    return {
      id: result.user.id,
      status: result.user.status,
      inviteSent: sendInviteLink,
      ...(sendInviteLink
        ? {}
        : { temporaryPassword: result.temporaryPassword }),
    };
  }

  async update(actor: AuthenticatedUser, userId: number, dto: UpdateUserDto) {
    this.assertUserManager(actor);
    const existing = await this.repository.findById(userId);
    if (!existing) throw new NotFoundException('User not found');
    this.assertTargetScope(actor, existing.tenantIds);
    if (dto.status === 'INACTIVE' && actor.id === userId)
      throw new ForbiddenException('You cannot make your own account inactive');
    const tenantIds =
      dto.tenantIds === undefined
        ? existing.tenantIds
        : this.normalizeTenantIds(dto.tenantIds);
    await this.assertActiveTenantAccess(actor, tenantIds);
    const email = dto.email?.trim().toLowerCase();
    if (
      email &&
      email !== existing.email &&
      (await this.repository.findByEmail(email))
    )
      throw new ConflictException('A user with this email already exists');
    const updated = await this.repository.updateUser(userId, {
      name: dto.name?.trim(),
      email,
      role: dto.role,
      status: dto.status,
      tenantIds,
    });
    if (!updated) throw new NotFoundException('User not found');
    return updated;
  }

  async resendInvite(actor: AuthenticatedUser, userId: number) {
    this.assertUserManager(actor);
    const user = await this.repository.findById(userId);
    if (!user) throw new NotFoundException('User not found');
    this.assertTargetScope(actor, user.tenantIds);
    if (user.status !== 'INVITED')
      throw new ForbiddenException(
        'Only invited users can receive a new invitation',
      );
    const result = await this.repository.resetTemporaryPassword(userId);
    if (!result) throw new NotFoundException('User not found');
    await this.sendInvitationEmail(
      result.user.name,
      result.user.email,
      result.temporaryPassword,
    );
    return { id: result.user.id, status: result.user.status, inviteSent: true };
  }

  private assertUserManager(actor: AuthenticatedUser) {
    if (
      actor.role !== ADMIN_ROLE.SUPER_ADMIN &&
      actor.role !== ADMIN_ROLE.ORGANIZATION_ADMIN
    )
      throw new ForbiddenException(
        'Only authorized administrators can manage users',
      );
  }

  private assertTargetScope(actor: AuthenticatedUser, tenantIds: string[]) {
    if (
      actor.role !== ADMIN_ROLE.SUPER_ADMIN &&
      !tenantIds.some((id) => actor.tenantIds.includes(id))
    )
      throw new ForbiddenException('Access to the requested user is forbidden');
  }

  private async assertActiveTenantAccess(
    actor: AuthenticatedUser,
    tenantIds: string[],
  ) {
    if (tenantIds.length === 0)
      throw new ForbiddenException('At least one organization is required');
    if (
      actor.role !== ADMIN_ROLE.SUPER_ADMIN &&
      tenantIds.some((id) => !actor.tenantIds.includes(id))
    )
      throw new ForbiddenException(
        'You cannot assign the requested organizations',
      );
    const activeTenants = await this.dbService.db
      .select({ id: schema.tenants.id })
      .from(schema.tenants)
      .where(
        and(
          inArray(schema.tenants.id, tenantIds),
          eq(schema.tenants.isActive, true),
        ),
      );
    if (activeTenants.length !== tenantIds.length)
      throw new NotFoundException(
        'One or more organizations were not found or are inactive',
      );
  }

  private normalizeTenantIds(tenantIds: string[]) {
    return [...new Set(tenantIds.map((id) => id.trim()).filter(Boolean))];
  }

  private resolveTenantScope(
    actor: AuthenticatedUser,
    requestedTenantId?: string,
  ): string[] | undefined {
    if (actor.role === ADMIN_ROLE.SUPER_ADMIN)
      return requestedTenantId?.trim() ? [requestedTenantId.trim()] : undefined;
    if (requestedTenantId && !actor.tenantIds.includes(requestedTenantId))
      throw new ForbiddenException(
        'Access to the requested organization is forbidden',
      );
    return requestedTenantId ? [requestedTenantId] : actor.tenantIds;
  }

  private async sendInvitationEmail(
    name: string,
    email: string,
    temporaryPassword: string,
  ) {
    await this.emailService.send({
      to: email,
      subject: 'Your Terms & Conditions administrator invitation',
      text: `Hello ${name},\n\nYou have been invited to access the Terms & Conditions portal.\n\nLogin: ${this.envService.getArbitrary('APP_LOGIN_URL', 'http://localhost:5173/login')}\nEmail: ${email}\nTemporary password: ${temporaryPassword}\n\nUse the login link above, then change your password when prompted.`,
    });
  }
}
