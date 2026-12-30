import { Module } from '@nestjs/common';
import { JwtModule, type JwtSignOptions } from '@nestjs/jwt';
import { CaslAbilityFactory } from './casl-ability.factory.js';
import { JwtAuthGuard } from './guards/jwt-auth.guard.js';
import { PermissionsGuard } from './guards/permissions.guard.js';
import { TenantGuard } from './guards/tenant.guard.js';
import { EnvService } from '../../core/src/config/env/index.js';
import { AuthService } from './auth.service.js';

@Module({
  imports: [
    JwtModule.registerAsync({
      inject: [EnvService],
      useFactory: (envService: EnvService) => ({
        secret: envService.get('JWT_ACCESS_SECRET'),
        signOptions: {
          expiresIn: envService.get('JWT_ACCESS_EXPIRES_IN') as JwtSignOptions['expiresIn'],
        },
      }),
    }),
  ],
  providers: [AuthService, CaslAbilityFactory, JwtAuthGuard, PermissionsGuard, TenantGuard],
  exports: [JwtModule, AuthService, CaslAbilityFactory, JwtAuthGuard, PermissionsGuard, TenantGuard],
})
export class AuthModule {}


