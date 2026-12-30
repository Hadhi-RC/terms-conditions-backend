import {
  ArrayMinSize,
  IsArray,
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsBoolean,
  IsString,
} from 'class-validator';
import {
  ADMIN_ROLES,
  type AdminRole,
} from '../../../core/src/db/schema/users/users.constants.js';

export class InviteUserDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsEmail()
  email!: string;

  @IsIn(ADMIN_ROLES)
  role!: AdminRole;

  @IsArray()
  @ArrayMinSize(1)
  @IsString({ each: true })
  tenantIds!: string[];

  @IsOptional()
  @IsBoolean()
  sendInviteLink?: boolean;
}
