import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import {
  ApiErrorResponseDto,
  ApiExceptionFilter,
  ApiResponseDto,
  ApiResponseInterceptor,
} from '../../../libs/core/src/http/index.js';
import { AppModule } from './app.module.js';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const config = app.get(ConfigService);
  const apiPrefix = config.getOrThrow<string>('API_PREFIX');

  app.setGlobalPrefix(apiPrefix, { exclude: ['health'] });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );
  app.useGlobalFilters(new ApiExceptionFilter());
  app.useGlobalInterceptors(new ApiResponseInterceptor());
  app.enableShutdownHooks();
  app.enableCors({
    origin: config
      .getOrThrow<string>('CORS_ORIGIN')
      .split(',')
      .map((origin) => origin.trim()),
    credentials: true,
  });

  const swaggerConfig = new DocumentBuilder()
    .setTitle('Terms & Conditions API')
    .setDescription('MVP Terms & Conditions service API')
    .setVersion('1.0')
    .addGlobalResponse({ status: 400, description: 'Invalid request', type: ApiErrorResponseDto })
    .addGlobalResponse({ status: 401, description: 'Authentication required', type: ApiErrorResponseDto })
    .addGlobalResponse({ status: 403, description: 'Insufficient permissions', type: ApiErrorResponseDto })
    .addGlobalResponse({ status: 404, description: 'Resource not found', type: ApiErrorResponseDto })
    .addGlobalResponse({ status: 500, description: 'Unexpected server error', type: ApiErrorResponseDto })
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup(`${apiPrefix}/docs`, app, document);

  await app.listen(config.getOrThrow<number>('PORT'), '0.0.0.0');
}

await bootstrap();
