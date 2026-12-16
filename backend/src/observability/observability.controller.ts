import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { readFileSync } from 'fs';
import { join } from 'path';
import { PrismaService } from '../prisma/prisma.service';
import { MetricsService } from './metrics.service';

function readPackageVersion(): string {
  try {
    const raw = readFileSync(join(process.cwd(), 'package.json'), 'utf8');
    const parsed = JSON.parse(raw) as { version?: string };
    return parsed.version ?? '0.0.1';
  } catch {
    return '0.0.1';
  }
}

@Controller()
export class ObservabilityController {
  private readonly fallbackVersion = readPackageVersion();

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
    private readonly metricsService: MetricsService,
  ) {}

  @Get('health')
  async health() {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return {
        status: 'ok',
        database: 'up',
        timestamp: new Date().toISOString(),
      };
    } catch {
      throw new ServiceUnavailableException({
        status: 'error',
        database: 'down',
        timestamp: new Date().toISOString(),
      });
    }
  }

  @Get('version')
  version() {
    return {
      service: 'hotel-bahia-api',
      version:
        this.configService.get<string>('APP_VERSION') || this.fallbackVersion,
      commit: this.configService.get<string>('GIT_COMMIT') || 'unknown',
      environment: this.configService.get<string>('NODE_ENV') || 'development',
    };
  }

  @Get('metrics')
  metrics() {
    return this.metricsService.getSnapshot();
  }
}
