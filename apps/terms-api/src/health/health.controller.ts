import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiServiceUnavailableResponse, ApiTags } from '@nestjs/swagger';
import { Public } from '../../../../libs/auth/src/index.js';
import { DbService } from '../../../../libs/core/src/db/index.js';
import { HealthResponseDto } from '../../../../libs/core/src/health/dto/health-response.dto.js';

@Public()
@ApiTags('Health')
@Controller('health')
export class HealthController {
  constructor(private readonly dbService: DbService) {}

  @Get()
  @ApiOperation({ summary: 'Check whether the API is running' })
  @ApiOkResponse({ type: HealthResponseDto, description: 'API is healthy' })
  check() {
    return { status: 'ok', service: 'terms-conditions-service' };
  }

  @Get('db')
  @ApiOperation({ summary: 'Check API database connectivity' })
  @ApiOkResponse({ type: HealthResponseDto, description: 'Database is reachable' })
  @ApiServiceUnavailableResponse({ description: 'Database is unavailable' })
  async checkDb() {
    await this.dbService.ping();
    return { status: 'ok', database: 'connected' };
  }
}
