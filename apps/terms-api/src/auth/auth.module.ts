import { Module } from '@nestjs/common';
import { JwtModule, type JwtSignOptions } from '@nestjs/jwt';
import {
  CaslAbilityFactory,
  JwtAuthGuard,
  PermissionsGuard,
  TenantGuard,
} from '../../../../libs/core/src/auth/index.js';
import { EnvService } from '../../../../libs/core/src/config/env/index.js';
import { AuthController } from './auth.controller.js';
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
  controllers: [AuthController],
  providers: [AuthService, CaslAbilityFactory, JwtAuthGuard, PermissionsGuard, TenantGuard],
  exports: [JwtModule, CaslAbilityFactory, JwtAuthGuard, PermissionsGuard, TenantGuard],
})
export class AuthModule {}
