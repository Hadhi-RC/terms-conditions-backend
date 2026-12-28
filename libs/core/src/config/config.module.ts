import { Global, Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { EnvModule, resolveEnvFilePaths, validateEnvironment } from './env/index.js';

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
