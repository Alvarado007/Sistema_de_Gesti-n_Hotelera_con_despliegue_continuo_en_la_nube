import {
  CallHandler,
  ExecutionContext,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { lastValueFrom, of, throwError } from 'rxjs';
import { PrismaService } from '../prisma/prisma.service';
import { HttpLoggingInterceptor } from './http-logging.interceptor';
import { JsonLoggerService } from './json-logger.service';
import { MetricsService } from './metrics.service';
import { ObservabilityController } from './observability.controller';

describe('Observability', () => {
  it('JsonLoggerService writes single-line JSON to stdout and stderr', () => {
    const stdoutSpy = jest
      .spyOn(process.stdout, 'write')
      .mockImplementation(() => true);
    const stderrSpy = jest
      .spyOn(process.stderr, 'write')
      .mockImplementation(() => true);

    const logger = new JsonLoggerService();
    logger.log('Servicio iniciado', 'Bootstrap');
    logger.warn({ event: 'slow_query', durationMs: 120 }, 'Prisma');
    logger.debug('Detalle');
    logger.verbose('Trace');
    logger.error('Fallo crítico', 'stack-trace', 'DB');

    expect(stdoutSpy).toHaveBeenCalledTimes(4);
    expect(stderrSpy).toHaveBeenCalledTimes(1);

    const logLine = JSON.parse(
      (stdoutSpy.mock.calls[0][0] as string).trim(),
    ) as { severity: string; message: string; context: string };
    expect(logLine.severity).toBe('INFO');
    expect(logLine.message).toBe('Servicio iniciado');
    expect(logLine.context).toBe('Bootstrap');

    stdoutSpy.mockRestore();
    stderrSpy.mockRestore();
  });

  it('ObservabilityController reports /health ok and 503 when DB is down', async () => {
    const prismaMock = {
      $queryRaw: jest.fn().mockResolvedValue([{ '?column?': 1 }]),
      reservation: { count: jest.fn().mockResolvedValue(5) },
    };
    const configMock = {
      get: jest.fn((key: string) => {
        if (key === 'APP_VERSION') return '1.0.0';
        if (key === 'GIT_COMMIT') return 'abc1234';
        return 'test';
      }),
    };
    const metrics = new MetricsService(prismaMock as unknown as PrismaService);
    const controller = new ObservabilityController(
      prismaMock as unknown as PrismaService,
      configMock as unknown as ConfigService,
      metrics,
    );

    const health = await controller.health();
    expect(health.status).toBe('ok');
    expect(health.database).toBe('up');

    const version = controller.version();
    expect(version.version).toBe('1.0.0');
    expect(version.commit).toBe('abc1234');

    metrics.recordRequest('GET', '/health', 200);
    metrics.recordRequest('POST', '/reservations', 409);
    const snapshot = await controller.metrics();
    expect(snapshot.http.requestsTotal).toBe(2);
    expect(snapshot.http.errorsTotal).toBe(1);
    expect(snapshot.domain.reservationsTotal).toBe(5);

    prismaMock.$queryRaw.mockRejectedValue(new Error('Connection refused'));
    await expect(controller.health()).rejects.toThrow(
      ServiceUnavailableException,
    );
  });

  it('HttpLoggingInterceptor records successful and failed requests', async () => {
    const prismaMock = {
      reservation: { count: jest.fn().mockResolvedValue(0) },
    };
    const logger = new JsonLoggerService();
    const logSpy = jest.spyOn(logger, 'log').mockImplementation();
    const warnSpy = jest.spyOn(logger, 'warn').mockImplementation();
    const metrics = new MetricsService(prismaMock as unknown as PrismaService);
    const interceptor = new HttpLoggingInterceptor(logger, metrics);

    const context = {
      getType: () => 'http',
      switchToHttp: () => ({
        getRequest: () => ({
          method: 'GET',
          originalUrl: '/catalog?guests=2',
          route: { path: '/catalog' },
          baseUrl: '',
        }),
        getResponse: () => ({ statusCode: 200 }),
      }),
    } as unknown as ExecutionContext;

    const okHandler: CallHandler = { handle: () => of({ ok: true }) };
    await lastValueFrom(interceptor.intercept(context, okHandler));
    expect(logSpy).toHaveBeenCalledTimes(1);

    const errHandler: CallHandler = {
      handle: () =>
        throwError(() => ({
          getStatus: () => 409,
        })),
    };
    await expect(
      lastValueFrom(interceptor.intercept(context, errHandler)),
    ).rejects.toBeDefined();
    expect(warnSpy).toHaveBeenCalledTimes(1);
  });
});
