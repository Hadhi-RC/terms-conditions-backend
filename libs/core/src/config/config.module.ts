import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { EnvModule } from './env/env.module.js';
import { resolveEnvFilePaths, validateEnvironment } from './env/env.schema.js';

@Global()
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      validate: validateEnvironment,
      envFilePath: resolveEnvFilePaths(),
    }),
    EnvModule,
  ],
  exports: [ConfigModule, EnvModule],
})
export class AppConfigModule {}
