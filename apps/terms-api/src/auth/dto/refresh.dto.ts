import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class RefreshDto {
  @ApiProperty({ description: 'Opaque refresh token issued by /auth/login or /auth/refresh' })
  @IsString()
  @IsNotEmpty()
  refreshToken!: string;
}
