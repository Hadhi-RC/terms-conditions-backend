import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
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
  UpdateUserDto,
  UserListQueryDto,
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
    @Query() query: UserListQueryDto,
  ) {
    return this.usersService.list(user, query);
  }

  @Get(':id')
  @RequirePermissions({ action: 'read', subject: 'User' })
  get(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.usersService.get(user, id);
  }

  @Post()
  @RequirePermissions({ action: 'create', subject: 'User' })
  invite(@CurrentUser() user: AuthenticatedUser, @Body() dto: InviteUserDto) {
    return this.usersService.invite(user, dto);
  }

  @Patch(':id')
  @RequirePermissions({ action: 'update', subject: 'User' })
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateUserDto,
  ) {
    return this.usersService.update(user, id, dto);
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
