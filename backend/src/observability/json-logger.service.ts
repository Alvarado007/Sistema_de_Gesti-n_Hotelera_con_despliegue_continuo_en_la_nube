import { Injectable, LoggerService } from '@nestjs/common';

type LogSeverity = 'INFO' | 'WARNING' | 'ERROR' | 'DEBUG' | 'DEFAULT';

@Injectable()
export class JsonLoggerService implements LoggerService {
  log(message: unknown, context?: string): void {
    this.write('INFO', message, context);
  }

  error(message: unknown, trace?: string, context?: string): void {
    this.write('ERROR', message, context, trace);
  }

  warn(message: unknown, context?: string): void {
    this.write('WARNING', message, context);
  }

  debug(message: unknown, context?: string): void {
    this.write('DEBUG', message, context);
  }

  verbose(message: unknown, context?: string): void {
    this.write('DEFAULT', message, context);
  }

  private write(
    severity: LogSeverity,
    message: unknown,
    context?: string,
    trace?: string,
  ): void {
    const payload =
      typeof message === 'object' && message !== null && !Array.isArray(message)
        ? {
            timestamp: new Date().toISOString(),
            severity,
            ...(context ? { context } : {}),
            ...(message as Record<string, unknown>),
            ...(trace ? { trace } : {}),
          }
        : {
            timestamp: new Date().toISOString(),
            severity,
            ...(context ? { context } : {}),
            message: String(message),
            ...(trace ? { trace } : {}),
          };

    const line = `${JSON.stringify(payload)}\n`;
    if (severity === 'ERROR') {
      process.stderr.write(line);
    } else {
      process.stdout.write(line);
    }
  }
}
