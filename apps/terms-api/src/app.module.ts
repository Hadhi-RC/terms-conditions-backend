import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { AuthModule } from '../../../libs/auth/src/auth.module.js';
import {
  JwtAuthGuard,
  PermissionsGuard,
  TenantGuard,
} from '../../../libs/auth/src/index.js';
import { AppConfigModule } from '../../../libs/core/src/config/config.module.js';
import { DbModule } from '../../../libs/core/src/db/index.js';
import { EmailModule } from '../../../libs/core/src/email/index.js';
import { TenantModule } from '../../../libs/tenant/src/index.js';
import { UsersModule } from '../../../libs/users/src/index.js';
import { AuthController } from './auth/auth.controller.js';
import { HealthController } from './health/health.controller.js';
import { TenantsController } from './tenants/tenants.controller.js';
import { UsersController } from './users/users.controller.js';

@Module({
  imports: [
    AppConfigModule,
    DbModule,
    EmailModule,
    AuthModule,
    TenantModule,
    UsersModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_GUARD, useClass: PermissionsGuard },
    { provide: APP_GUARD, useClass: TenantGuard },
  ],
  controllers: [
    AuthController,
    HealthController,
    TenantsController,
    UsersController,
  ],
})
export class AppModule {}
