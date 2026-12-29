import { ApiProperty } from '@nestjs/swagger';
import { ApiResponseDto } from '../../../../../libs/core/src/http/index.js';

export class HealthDataDto {
  @ApiProperty({ example: 'ok' })
  status!: string;

  @ApiProperty({ example: 'terms-conditions-service', required: false })
  service?: string;

  @ApiProperty({ example: 'connected', required: false })
  database?: string;
}

export class HealthResponseDto extends ApiResponseDto<HealthDataDto> {
  @ApiProperty({ type: HealthDataDto })
  declare data: HealthDataDto;
}
