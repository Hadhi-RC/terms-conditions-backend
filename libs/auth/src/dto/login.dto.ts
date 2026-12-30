import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'superadmin@provenance.local' })
  @IsEmail()
  email!: string;

  @ApiProperty({ example: 'ChangeMe123!SuperAdmin', format: 'password' })
  @IsString()
  @IsNotEmpty()
  password!: string;
}
