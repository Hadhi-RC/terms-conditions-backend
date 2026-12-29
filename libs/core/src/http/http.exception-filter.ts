import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import {
  INTERNAL_SERVER_ERROR_MESSAGE,
  VALIDATION_ERROR_MESSAGE,
} from './http.constants.js';
import type { ApiErrorResponseDto } from './api-response.dto.js';

@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const response = host.switchToHttp().getResponse<Response>();
    const request = host.switchToHttp().getRequest<Request>();
    const isHttpException = exception instanceof HttpException;
    const statusCode = isHttpException
      ? exception.getStatus()
      : HttpStatus.INTERNAL_SERVER_ERROR;
    const exceptionResponse = isHttpException ? exception.getResponse() : undefined;
    const { message, errors } = this.getMessage(exceptionResponse, statusCode);

    if (!isHttpException || statusCode >= HttpStatus.INTERNAL_SERVER_ERROR) {
      this.logger.error(exception instanceof Error ? exception.stack : exception);
    }

    const body: ApiErrorResponseDto = {
      success: false,
      message,
      ...(errors ? { errors } : {}),
      statusCode,
      error: HttpStatus[statusCode] ?? 'Error',
      timestamp: new Date().toISOString(),
      path: request.originalUrl ?? request.url,
    };

    response.status(statusCode).json(body);
  }

  private getMessage(
    exceptionResponse: string | object | undefined,
    statusCode: number,
  ): { message: string; errors?: string[] } {
    if (typeof exceptionResponse === 'string') {
      return { message: exceptionResponse };
    }

    if (exceptionResponse && typeof exceptionResponse === 'object') {
      const response = exceptionResponse as { message?: string | string[] };
      if (Array.isArray(response.message)) {
        return { message: VALIDATION_ERROR_MESSAGE, errors: response.message };
      }
      if (response.message) {
        return { message: response.message };
      }
    }

    return {
      message:
        statusCode >= HttpStatus.INTERNAL_SERVER_ERROR
          ? INTERNAL_SERVER_ERROR_MESSAGE
          : 'Request failed',
    };
  }
}
