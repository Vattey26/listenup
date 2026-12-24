import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
} from '@nestjs/common';
import type { Response } from 'express';

@Catch(HttpException)
export class HttpExceptionFilter implements ExceptionFilter {
  catch(exception: HttpException, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    const status = exception.getStatus();
    const body = exception.getResponse();
    const raw =
      typeof body === 'string'
        ? body
        : ((body as { message?: string | string[] }).message ??
          exception.message);
    res.status(status).json({
      statusCode: status,
      message: Array.isArray(raw) ? raw : [raw],
      error: exception.name
        .replace('Exception', '')
        .replace(/([a-z])([A-Z])/g, '$1 $2'),
    });
  }
}
