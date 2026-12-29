import { ApiProperty } from '@nestjs/swagger';
import { ApiResponseDto } from '../../../../../libs/core/src/http/index.js';

export class LoginResponseDto {
  @ApiProperty({ description: 'Short-lived JWT access token' })
  accessToken!: string;

  @ApiProperty({ description: 'Opaque refresh token for session renewal' })
  refreshToken!: string;

  @ApiProperty({ example: false })
  mustChangePassword!: boolean;
}

export class RefreshResponseDto {
  @ApiProperty({ description: 'Newly issued short-lived JWT access token' })
  accessToken!: string;

  @ApiProperty({ description: 'Rotated opaque refresh token' })
  refreshToken!: string;
}

export class TenantMembershipDto {
  @ApiProperty({ example: '01JPROVDEFAULTORG000000001' })
  id!: string;

  @ApiProperty({ example: true })
  isDefault!: boolean;
}

export class MeResponseDto {
  @ApiProperty({ example: 1 })
  id!: number;

  @ApiProperty({ example: 'Platform Super Admin' })
  name!: string;

  @ApiProperty({ example: 'superadmin@provenance.local' })
  email!: string;

  @ApiProperty({ example: 'Super Admin' })
  role!: string;

  @ApiProperty({ example: false })
  mustChangePassword!: boolean;

  @ApiProperty({ type: [TenantMembershipDto] })
  tenants!: TenantMembershipDto[];
}

export class ActionResponseDto {
  @ApiProperty({ example: 'Logged out successfully' })
  message!: string;
}

export class LoginApiResponseDto extends ApiResponseDto<LoginResponseDto> {
  @ApiProperty({ type: LoginResponseDto })
  declare data: LoginResponseDto;
}

export class RefreshApiResponseDto extends ApiResponseDto<RefreshResponseDto> {
  @ApiProperty({ type: RefreshResponseDto })
  declare data: RefreshResponseDto;
}

export class MeApiResponseDto extends ApiResponseDto<MeResponseDto> {
  @ApiProperty({ type: MeResponseDto })
  declare data: MeResponseDto;
}
