import { Controller, Get } from '@nestjs/common';
import { Public } from '../../../../libs/core/src/auth/index.js';
import { DbService } from '../../../../libs/core/src/db/index.js';

@Public()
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
