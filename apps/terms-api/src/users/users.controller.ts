import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import {
  CurrentUser,
  RequirePermissions,
  type AuthenticatedUser,
} from '../../../../libs/auth/src/index.js';
import {
  InviteUserDto,
  UsersService,
} from '../../../../libs/users/src/index.js';

@ApiTags('Users')
@ApiBearerAuth()
@Controller('users')
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @RequirePermissions({ action: 'read', subject: 'User' })
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query('tenantId') tenantId?: string,
    @Query('page', new ParseIntPipe({ optional: true })) page = 1,
  ) {
    return this.usersService.list(user, tenantId, page);
  }

  @Post()
  @RequirePermissions({ action: 'create', subject: 'User' })
  invite(@CurrentUser() user: AuthenticatedUser, @Body() dto: InviteUserDto) {
    return this.usersService.invite(user, dto);
  }

  @Post(':id/resend-invite')
  @RequirePermissions({ action: 'create', subject: 'User' })
  resendInvite(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.usersService.resendInvite(user, id);
  }
}
