import { Body, Controller, Get, Param, ParseIntPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser, RequirePermissions, type AuthenticatedUser } from '../../../../libs/auth/src/index.js';
import { TenantService } from '../../../../libs/tenant/src/index.js';
import { CreateTenantDto } from '../../../../libs/tenant/src/dto/create-tenant.dto.js';
import { UpdateTenantDto } from '../../../../libs/tenant/src/dto/update-tenant.dto.js';

@ApiTags('Tenants')
@ApiBearerAuth()
@Controller('tenants')
export class TenantsController {
  constructor(private readonly tenantService: TenantService) {}

  @Get()
  @RequirePermissions({ action: 'read', subject: 'Tenant' })
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query('search') search = '',
    @Query('page', new ParseIntPipe({ optional: true })) page = 1,
  ) {
    return this.tenantService.list(user, { search, page });
  }

  @Post()
  @RequirePermissions({ action: 'create', subject: 'Tenant' })
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateTenantDto) {
    return this.tenantService.create(user, dto);
  }

  @Get(':id')
  @RequirePermissions({ action: 'read', subject: 'Tenant' })
  get(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.tenantService.get(user, id);
  }

  @Patch(':id')
  @RequirePermissions({ action: 'update', subject: 'Tenant' })
  update(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string, @Body() dto: UpdateTenantDto) {
    return this.tenantService.update(user, id, dto);
  }
}
