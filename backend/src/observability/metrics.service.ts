import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class MetricsService {
  private httpRequestsTotal = 0;
  private httpErrorsTotal = 0;
  private readonly requestsByRoute = new Map<string, number>();

  constructor(private readonly prisma: PrismaService) {}

  recordRequest(method: string, path: string, statusCode: number): void {
    this.httpRequestsTotal += 1;
    if (statusCode >= 400) {
      this.httpErrorsTotal += 1;
    }
    const key = `${method.toUpperCase()} ${path}`;
    this.requestsByRoute.set(key, (this.requestsByRoute.get(key) ?? 0) + 1);
  }

  async getSnapshot() {
    const memory = process.memoryUsage();
    let reservationsCount: number | null = null;
    try {
      reservationsCount = await this.prisma.reservation.count();
    } catch {
      reservationsCount = null;
    }

    return {
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.round(process.uptime() * 100) / 100,
      memoryMb: {
        rss: Math.round((memory.rss / 1024 / 1024) * 100) / 100,
        heapTotal: Math.round((memory.heapTotal / 1024 / 1024) * 100) / 100,
        heapUsed: Math.round((memory.heapUsed / 1024 / 1024) * 100) / 100,
      },
      http: {
        requestsTotal: this.httpRequestsTotal,
        errorsTotal: this.httpErrorsTotal,
        routes: Object.fromEntries(this.requestsByRoute.entries()),
      },
      domain: {
        reservationsTotal: reservationsCount,
      },
    };
  }
}
