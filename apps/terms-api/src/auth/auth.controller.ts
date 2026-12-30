import { Body, Controller, Get, HttpCode, HttpStatus, Post } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBadRequestResponse,
  ApiBody,
  ApiExtraModels,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import {
  AllowPasswordChangeRequired,
  CurrentUser,
  Public,
  type AuthenticatedUser,
} from '../../../../libs/auth/src/index.js';
import { AuthService } from '../../../../libs/auth/src/auth.service.js';
import {
  LoginResponseDto,
  LoginApiResponseDto,
  ActionResponseDto,
  MeApiResponseDto,
  MeResponseDto,
  RefreshApiResponseDto,
  RefreshResponseDto,
} from '../../../../libs/auth/src/dto/auth-response.dto.js';
import { ChangePasswordDto } from '../../../../libs/auth/src/dto/change-password.dto.js';
import { LoginDto } from '../../../../libs/auth/src/dto/login.dto.js';
import { LogoutDto } from '../../../../libs/auth/src/dto/logout.dto.js';
import { RefreshDto } from '../../../../libs/auth/src/dto/refresh.dto.js';

@ApiTags('Auth')
@ApiExtraModels(
  LoginDto,
  RefreshDto,
  LogoutDto,
  ChangePasswordDto,
  LoginResponseDto,
  LoginApiResponseDto,
  ActionResponseDto,
  RefreshApiResponseDto,
  MeApiResponseDto,
  RefreshResponseDto,
  MeResponseDto,
)
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiBody({ type: LoginDto })
  @ApiOperation({ summary: 'Authenticate with email and password' })
  @ApiOkResponse({ type: LoginApiResponseDto, description: 'Login succeeded' })
  @ApiBadRequestResponse({ description: 'Email or password format is invalid' })
  @ApiUnauthorizedResponse({ description: 'Invalid credentials or inactive/disabled account' })
  login(@Body() dto: LoginDto): Promise<LoginResponseDto> {
    return this.authService.login(dto);
  }

  @Public()
  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiBody({ type: RefreshDto })
  @ApiOperation({ summary: 'Rotate refresh token and issue a new access token' })
  @ApiOkResponse({ type: RefreshApiResponseDto, description: 'Token refreshed successfully' })
  @ApiBadRequestResponse({ description: 'Refresh token is missing or malformed' })
  @ApiUnauthorizedResponse({ description: 'Invalid, expired, or revoked refresh token' })
  refresh(@Body() dto: RefreshDto): Promise<RefreshResponseDto> {
    return this.authService.refresh(dto);
  }

  @ApiBearerAuth()
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiBody({ type: LogoutDto })
  @ApiOperation({ summary: 'Revoke the supplied refresh token' })
  @ApiOkResponse({ type: ActionResponseDto, description: 'Session logged out successfully' })
  @ApiBadRequestResponse({ description: 'Refresh token is missing or malformed' })
  @ApiUnauthorizedResponse({
    description: 'Authentication token is missing, invalid, or the session is already logged out',
  })
  logout(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: LogoutDto,
  ): Promise<ActionResponseDto> {
    return this.authService.logout(user.id, dto);
  }

  @ApiBearerAuth()
  @AllowPasswordChangeRequired()
  @Post('change-password')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiBody({ type: ChangePasswordDto })
  @ApiOperation({ summary: 'Change the signed-in user password' })
  @ApiNoContentResponse({ description: 'Password updated' })
  @ApiBadRequestResponse({ description: 'Password does not meet validation requirements' })
  @ApiUnauthorizedResponse({ description: 'Authentication token or current password is invalid' })
  @ApiForbiddenResponse({ description: 'Password change is required before this resource can be accessed' })
  async changePassword(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ChangePasswordDto,
  ): Promise<void> {
    await this.authService.changePassword(user.id, dto);
  }

  @ApiBearerAuth()
  @AllowPasswordChangeRequired()
  @Get('me')
  @ApiOperation({ summary: 'Return the signed-in user profile, role, and tenants' })
  @ApiOkResponse({ type: MeApiResponseDto, description: 'Profile returned successfully' })
  @ApiUnauthorizedResponse({ description: 'Authentication token is missing or invalid' })
  @ApiForbiddenResponse({ description: 'Password change is required before this resource can be accessed' })
  me(@CurrentUser() user: AuthenticatedUser): Promise<MeResponseDto> {
    return this.authService.me(user.id);
  }
}
