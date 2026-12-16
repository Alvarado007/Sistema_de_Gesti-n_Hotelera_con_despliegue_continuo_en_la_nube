import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { catchError, Observable, tap, throwError } from 'rxjs';
import { JsonLoggerService } from './json-logger.service';
import { MetricsService } from './metrics.service';

@Injectable()
export class HttpLoggingInterceptor implements NestInterceptor {
  constructor(
    private readonly logger: JsonLoggerService,
    private readonly metrics: MetricsService,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') {
      return next.handle();
    }

    const http = context.switchToHttp();
    const request = http.getRequest<
      Omit<Request, 'route'> & {
        user?: { id?: string };
        route?: { path?: string };
      }
    >();
    const response = http.getResponse<Response>();
    const startedAt = Date.now();
    const method = request.method;
    const routePath = request.route?.path;
    const path = routePath
      ? `${request.baseUrl ?? ''}${routePath}`
      : request.originalUrl.split('?')[0];

    return next.handle().pipe(
      tap(() => {
        const statusCode = response.statusCode;
        const durationMs = Date.now() - startedAt;
        this.metrics.recordRequest(method, path, statusCode);
        this.logger.log(
          {
            event: 'http_request',
            method,
            path,
            statusCode,
            durationMs,
            userId: request.user?.id ?? null,
          },
          'HTTP',
        );
      }),
      catchError((error: unknown) => {
        const statusCode =
          typeof error === 'object' &&
          error !== null &&
          'getStatus' in error &&
          typeof (error as { getStatus: () => number }).getStatus === 'function'
            ? (error as { getStatus: () => number }).getStatus()
            : 500;
        const durationMs = Date.now() - startedAt;
        this.metrics.recordRequest(method, path, statusCode);
        this.logger.warn(
          {
            event: 'http_request_error',
            method,
            path,
            statusCode,
            durationMs,
            userId: request.user?.id ?? null,
          },
          'HTTP',
        );
        return throwError(() => error);
      }),
    );
  }
}
