import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { and, eq, inArray } from 'drizzle-orm';
import { ADMIN_ROLE, DbService, schema } from '../../core/src/db/index.js';
import { EmailService } from '../../core/src/email/index.js';
import { EnvService } from '../../core/src/config/env/index.js';
import type { AuthenticatedUser } from '../../auth/src/index.js';
import type { InviteUserDto } from './dto/invite-user.dto.js';
import { UsersRepository, USER_PAGE_SIZE } from './users.repository.js';

@Injectable()
export class UsersService {
  constructor(
    private readonly repository: UsersRepository,
    private readonly dbService: DbService,
    private readonly emailService: EmailService,
    private readonly envService: EnvService,
  ) {}

  async list(
    actor: AuthenticatedUser,
    tenantId: string | undefined,
    page: number,
  ) {
    const currentPage = Math.max(1, page);
    const scopedTenantId = this.resolveTenantScope(actor, tenantId);
    const result = await this.repository.list(scopedTenantId, currentPage);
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

  async invite(actor: AuthenticatedUser, dto: InviteUserDto) {
    if (
      actor.role !== ADMIN_ROLE.SUPER_ADMIN &&
      actor.role !== ADMIN_ROLE.ORGANIZATION_ADMIN
    )
      throw new ForbiddenException(
        'Only authorized administrators can invite users',
      );
    const tenantIds = [
      ...new Set(dto.tenantIds.map((id) => id.trim()).filter(Boolean)),
    ];
    if (
      tenantIds.length === 0 ||
      (actor.role !== ADMIN_ROLE.SUPER_ADMIN &&
        tenantIds.some((id) => !actor.tenantIds.includes(id)))
    )
      throw new ForbiddenException(
        'You cannot invite users to the requested organization',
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
    const email = dto.email.trim().toLowerCase();
    if (await this.repository.findByEmail(email))
      throw new ConflictException('A user with this email already exists');
    const result = await this.repository.createInvite({
      name: dto.name.trim(),
      email,
      role: dto.role,
      tenantIds,
    });
    await this.emailService.send({
      to: email,
      subject: 'Your Terms & Conditions administrator invitation',
      text: `Hello ${result.user.name},\n\nYou have been invited to access the Terms & Conditions portal.\n\nLogin: ${this.envService.getArbitrary('APP_LOGIN_URL', 'http://localhost:5173/login')}\nEmail: ${email}\nTemporary password: ${result.temporaryPassword}\n\nUse the login link above, then change your password when prompted.`,
    });
    return { id: result.user.id, status: result.user.status };
  }

  async resendInvite(actor: AuthenticatedUser, userId: number) {
    if (
      actor.role !== ADMIN_ROLE.SUPER_ADMIN &&
      actor.role !== ADMIN_ROLE.ORGANIZATION_ADMIN
    )
      throw new ForbiddenException(
        'Only authorized administrators can resend invitations',
      );
    const [user] = await this.dbService.db
      .select()
      .from(schema.adminUsers)
      .where(eq(schema.adminUsers.id, userId))
      .limit(1);
    if (!user) throw new NotFoundException('User not found');
    const tenantIds =
      (await this.repository.findTenantIds([userId])).get(userId) ?? [];
    if (
      actor.role !== ADMIN_ROLE.SUPER_ADMIN &&
      !tenantIds.some((id) => actor.tenantIds.includes(id))
    )
      throw new ForbiddenException('Access to the requested user is forbidden');
    if (user.status !== 'INVITED')
      throw new ForbiddenException(
        'Only invited users can receive a new invitation',
      );
    const result = await this.repository.resetTemporaryPassword(userId);
    if (!result) throw new NotFoundException('User not found');
    await this.emailService.send({
      to: result.user.email,
      subject: 'Your Terms & Conditions administrator invitation',
      text: `Hello ${result.user.name},\n\nYour Terms & Conditions portal invitation has been resent.\n\nLogin: ${this.envService.getArbitrary('APP_LOGIN_URL', 'http://localhost:5173/login')}\nEmail: ${result.user.email}\nTemporary password: ${result.temporaryPassword}\n\nUse the login link above, then change your password when prompted.`,
    });
    return { id: result.user.id, status: result.user.status };
  }

  private resolveTenantScope(
    actor: AuthenticatedUser,
    requestedTenantId?: string,
  ): string | undefined {
    if (actor.role === ADMIN_ROLE.SUPER_ADMIN)
      return requestedTenantId?.trim() || undefined;
    if (requestedTenantId && !actor.tenantIds.includes(requestedTenantId))
      throw new ForbiddenException(
        'Access to the requested organization is forbidden',
      );
    return requestedTenantId ?? actor.tenantIds[0];
  }
}
