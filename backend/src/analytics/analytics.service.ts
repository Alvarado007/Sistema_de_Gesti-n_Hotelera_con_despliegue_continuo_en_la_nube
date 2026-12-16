import { Injectable } from '@nestjs/common';
import { ReservationStatus, RoomStatus } from '@prisma/client';
import { formatIsoDate } from '../common/date.utils';
import { PrismaService } from '../prisma/prisma.service';

export interface DailyOccupancyPoint {
  date: string;
  occupiedRooms: number;
  totalRooms: number;
  occupancyRate: number;
}

export interface MonthlyRevenuePoint {
  month: string;
  lodgingRevenue: number;
  minibarRevenue: number;
  cancellationRevenue: number;
  totalRevenue: number;
  reservationsCount: number;
}

export interface AdminDashboardResponse {
  summary: {
    totalRooms: number;
    operationalRooms: number;
    todayOccupancyRate: number;
    totalAccumulatedRevenue: number;
    lowStockAlertsCount: number;
  };
  roomsByStatus: Record<RoomStatus, number>;
  reservationsByStatus: Record<ReservationStatus, number>;
  dailyOccupancy: DailyOccupancyPoint[];
  monthlyRevenue: MonthlyRevenuePoint[];
}

@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  async getDashboard(days = 14): Promise<AdminDashboardResponse> {
    const safeDays = Math.min(60, Math.max(1, days));

    const [rooms, reservations, supplies] = await Promise.all([
      this.prisma.room.findMany({ select: { id: true, status: true } }),
      this.prisma.reservation.findMany({
        select: {
          status: true,
          checkInDate: true,
          checkOutDate: true,
          baseAmount: true,
          highSeasonSurcharge: true,
          minibarTotal: true,
          cancellationFee: true,
          totalAmount: true,
        },
      }),
      this.prisma.roomSupply.findMany({
        select: { quantity: true, minThreshold: true },
      }),
    ]);

    const roomsByStatus: Record<RoomStatus, number> = {
      [RoomStatus.DISPONIBLE]: 0,
      [RoomStatus.OCUPADA]: 0,
      [RoomStatus.EN_LIMPIEZA]: 0,
      [RoomStatus.EN_MANTENIMIENTO]: 0,
    };
    for (const room of rooms) {
      roomsByStatus[room.status]++;
    }

    const reservationsByStatus: Record<ReservationStatus, number> = {
      [ReservationStatus.PENDIENTE]: 0,
      [ReservationStatus.CONFIRMADA]: 0,
      [ReservationStatus.EN_CURSO]: 0,
      [ReservationStatus.FINALIZADA]: 0,
      [ReservationStatus.CANCELADA]: 0,
    };
    for (const res of reservations) {
      reservationsByStatus[res.status]++;
    }

    const totalRooms = rooms.length;
    const operationalRooms =
      totalRooms - roomsByStatus[RoomStatus.EN_MANTENIMIENTO];
    const denominator =
      operationalRooms > 0 ? operationalRooms : totalRooms || 1;

    // Daily occupancy for the last `safeDays` days up to today (UTC)
    const now = new Date();
    const todayUtc = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
    );

    const occupancyStatuses = new Set<ReservationStatus>([
      ReservationStatus.CONFIRMADA,
      ReservationStatus.EN_CURSO,
      ReservationStatus.FINALIZADA,
    ]);

    const dailyOccupancy: DailyOccupancyPoint[] = [];
    for (let offset = safeDays - 1; offset >= 0; offset--) {
      const day = new Date(todayUtc.getTime() - offset * 24 * 60 * 60 * 1000);
      const dayMs = day.getTime();
      const occupiedRooms = reservations.filter(
        (res) =>
          occupancyStatuses.has(res.status) &&
          res.checkInDate.getTime() <= dayMs &&
          dayMs < res.checkOutDate.getTime(),
      ).length;

      dailyOccupancy.push({
        date: formatIsoDate(day),
        occupiedRooms,
        totalRooms: operationalRooms,
        occupancyRate: Math.round((occupiedRooms / denominator) * 1000) / 10,
      });
    }

    // Monthly accumulated revenue
    const monthlyMap = new Map<string, MonthlyRevenuePoint>();
    let totalAccumulatedRevenue = 0;

    for (const res of reservations) {
      if (res.status === ReservationStatus.PENDIENTE) continue;

      const monthKey = formatIsoDate(res.checkInDate).slice(0, 7);
      const bucket = monthlyMap.get(monthKey) ?? {
        month: monthKey,
        lodgingRevenue: 0,
        minibarRevenue: 0,
        cancellationRevenue: 0,
        totalRevenue: 0,
        reservationsCount: 0,
      };

      if (res.status === ReservationStatus.CANCELADA) {
        const fee = Number(res.cancellationFee);
        bucket.cancellationRevenue += fee;
        bucket.totalRevenue += fee;
        totalAccumulatedRevenue += fee;
      } else {
        const lodging =
          Number(res.baseAmount) + Number(res.highSeasonSurcharge);
        const minibar = Number(res.minibarTotal);
        const total = Number(res.totalAmount);
        bucket.lodgingRevenue += lodging;
        bucket.minibarRevenue += minibar;
        bucket.totalRevenue += total;
        bucket.reservationsCount += 1;
        totalAccumulatedRevenue += total;
      }

      monthlyMap.set(monthKey, bucket);
    }

    const monthlyRevenue = Array.from(monthlyMap.values()).sort((a, b) =>
      a.month.localeCompare(b.month),
    );

    const lowStockAlertsCount = supplies.filter(
      (s) => s.quantity <= s.minThreshold,
    ).length;

    const todayOccupancyRate =
      dailyOccupancy[dailyOccupancy.length - 1]?.occupancyRate ?? 0;

    return {
      summary: {
        totalRooms,
        operationalRooms,
        todayOccupancyRate,
        totalAccumulatedRevenue:
          Math.round(totalAccumulatedRevenue * 100) / 100,
        lowStockAlertsCount,
      },
      roomsByStatus,
      reservationsByStatus,
      dailyOccupancy,
      monthlyRevenue,
    };
  }
}
