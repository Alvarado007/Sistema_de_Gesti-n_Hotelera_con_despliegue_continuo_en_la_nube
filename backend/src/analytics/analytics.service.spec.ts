import { ReservationStatus, RoomStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AnalyticsService } from './analytics.service';

describe('AnalyticsService', () => {
  it('computes summary KPIs, daily occupancy, monthly revenue, and reservation counts', async () => {
    const now = new Date();
    const todayUtc = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
    );
    const tomorrowUtc = new Date(todayUtc.getTime() + 24 * 60 * 60 * 1000);

    const prismaMock = {
      room: {
        findMany: jest.fn().mockResolvedValue([
          { id: 'r1', status: RoomStatus.OCUPADA },
          { id: 'r2', status: RoomStatus.DISPONIBLE },
          { id: 'r3', status: RoomStatus.EN_MANTENIMIENTO },
        ]),
      },
      reservation: {
        findMany: jest.fn().mockResolvedValue([
          {
            status: ReservationStatus.EN_CURSO,
            checkInDate: todayUtc,
            checkOutDate: tomorrowUtc,
            baseAmount: '240000',
            highSeasonSurcharge: '48000',
            minibarTotal: '12000',
            cancellationFee: '0',
            totalAmount: '300000',
          },
          {
            status: ReservationStatus.CANCELADA,
            checkInDate: todayUtc,
            checkOutDate: tomorrowUtc,
            baseAmount: '240000',
            highSeasonSurcharge: '0',
            minibarTotal: '0',
            cancellationFee: '240000',
            totalAmount: '240000',
          },
        ]),
      },
      roomSupply: {
        findMany: jest.fn().mockResolvedValue([
          { quantity: 1, minThreshold: 2 },
          { quantity: 4, minThreshold: 2 },
        ]),
      },
    };

    const service = new AnalyticsService(
      prismaMock as unknown as PrismaService,
    );
    const dashboard = await service.getDashboard(7);

    expect(dashboard.summary.totalRooms).toBe(3);
    expect(dashboard.summary.operationalRooms).toBe(2);
    expect(dashboard.summary.todayOccupancyRate).toBe(50);
    expect(dashboard.summary.totalAccumulatedRevenue).toBe(540000);
    expect(dashboard.summary.lowStockAlertsCount).toBe(1);
    expect(dashboard.reservationsByStatus[ReservationStatus.EN_CURSO]).toBe(1);
    expect(dashboard.reservationsByStatus[ReservationStatus.CANCELADA]).toBe(1);
    expect(dashboard.dailyOccupancy).toHaveLength(7);
    expect(dashboard.monthlyRevenue).toHaveLength(1);
    expect(dashboard.monthlyRevenue[0].minibarRevenue).toBe(12000);
  });
});
