import { Module } from '@nestjs/common';
import { AppConfigModule } from '../../../libs/core/src/config/config.module.js';
import { DbModule } from '../../../libs/core/src/db/index.js';
import { AcceptancesModule } from './acceptances/acceptances.module.js';
import { AgreementsModule } from './agreements/agreements.module.js';
import { AuditModule } from './audit/audit.module.js';
import { AuthModule } from './auth/auth.module.js';
import { HealthModule } from './health/health.module.js';
import { TenantsModule } from './tenants/tenants.module.js';
import { UsersModule } from './users/users.module.js';

@Module({
  imports: [
    AppConfigModule,
    DbModule,
    HealthModule,
    AuthModule,
    TenantsModule,
    UsersModule,
    AgreementsModule,
    AcceptancesModule,
    AuditModule,
  ],
})
export class AppModule {}
