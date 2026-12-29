import { Controller, Get } from '@nestjs/common';
import { DbService } from '../../../../libs/core/src/db/index.js';

@Controller('health')
export class HealthController {
  constructor(private readonly dbService: DbService) {}

  @Get()
  check() {
    return { status: 'ok', service: 'terms-conditions-service' };
  }

  @Get('db')
  async checkDb() {
    await this.dbService.ping();
    return { status: 'ok', database: 'connected' };
  }
}
