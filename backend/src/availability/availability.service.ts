import { Injectable } from '@nestjs/common';
import { ReservationStatus, RoomStatus } from '@prisma/client';
import { formatIsoDate, parseDateRange } from '../common/date.utils';
import { BLOCKING_RESERVATION_STATUSES } from '../common/reservation.constants';
import { PrismaService } from '../prisma/prisma.service';
import { AvailabilityQueryDto } from './dto/availability-query.dto';
import { CalendarQueryDto } from './dto/calendar-query.dto';

export type CalendarCellStatus =
  'DISPONIBLE' | 'RESERVADA' | 'OCUPADA' | 'LIMPIEZA' | 'MANTENIMIENTO';

export interface CalendarReservationSummary {
  id: string;
  code: string;
  status: ReservationStatus;
  guestName: string;
  checkInDate: string;
  checkOutDate: string;
}

export interface CalendarDayCell {
  day: number;
  date: string;
  status: CalendarCellStatus;
  reservation: CalendarReservationSummary | null;
}

export interface CalendarRoomRow {
  roomId: string;
  number: string;
  floor: number;
  operationalStatus: RoomStatus;
  roomType: {
    id: string;
    name: string;
    tint: string;
  };
  days: CalendarDayCell[];
}

export interface MonthlyCalendarResponse {
  year: number;
  month: number;
  daysInMonth: number;
  rooms: CalendarRoomRow[];
}

@Injectable()
export class AvailabilityService {
  constructor(private readonly prisma: PrismaService) {}

  async findAvailableRooms(query: AvailabilityQueryDto) {
    const { checkIn, checkOut, nights } = parseDateRange(
      query.checkIn,
      query.checkOut,
    );

    const rooms = await this.prisma.room.findMany({
      where: {
        status: { not: RoomStatus.EN_MANTENIMIENTO },
        ...(query.roomTypeId ? { roomTypeId: query.roomTypeId } : {}),
        roomType: {
          isActive: true,
          ...(query.guests !== undefined
            ? { capacity: { gte: query.guests } }
            : {}),
        },
        reservations: {
          none: {
            status: { in: BLOCKING_RESERVATION_STATUSES },
            checkInDate: { lt: checkOut },
            checkOutDate: { gt: checkIn },
          },
        },
      },
      include: {
        roomType: true,
      },
      orderBy: [{ roomType: { basePrice: 'asc' } }, { number: 'asc' }],
    });

    return {
      checkIn: formatIsoDate(checkIn),
      checkOut: formatIsoDate(checkOut),
      nights,
      totalAvailable: rooms.length,
      rooms: rooms.map((room) => ({
        id: room.id,
        number: room.number,
        floor: room.floor,
        status: room.status,
        roomType: {
          id: room.roomType.id,
          name: room.roomType.name,
          slug: room.roomType.slug,
          capacity: room.roomType.capacity,
          basePrice: Number(room.roomType.basePrice),
          tint: room.roomType.tint,
          imageUrls: room.roomType.imageUrls,
        },
      })),
    };
  }

  async getMonthlyCalendar(
    query: CalendarQueryDto,
  ): Promise<MonthlyCalendarResponse> {
    const now = new Date();
    const year = query.year ?? now.getUTCFullYear();
    const month = query.month ?? now.getUTCMonth() + 1;

    const monthStart = new Date(Date.UTC(year, month - 1, 1));
    const nextMonthStart = new Date(Date.UTC(year, month, 1));
    const daysInMonth = Math.round(
      (nextMonthStart.getTime() - monthStart.getTime()) / (24 * 60 * 60 * 1000),
    );

    const rooms = await this.prisma.room.findMany({
      include: {
        roomType: {
          select: { id: true, name: true, tint: true },
        },
        reservations: {
          where: {
            status: { in: BLOCKING_RESERVATION_STATUSES },
            checkInDate: { lt: nextMonthStart },
            checkOutDate: { gt: monthStart },
          },
          include: {
            user: {
              select: { fullName: true },
            },
          },
          orderBy: { checkInDate: 'asc' },
        },
      },
      orderBy: { number: 'asc' },
    });

    const rows: CalendarRoomRow[] = rooms.map((room) => {
      const days: CalendarDayCell[] = [];
      for (let day = 1; day <= daysInMonth; day++) {
        const currentDay = new Date(Date.UTC(year, month - 1, day));
        const currentMs = currentDay.getTime();

        const activeReservation = room.reservations.find(
          (res) =>
            res.checkInDate.getTime() <= currentMs &&
            currentMs < res.checkOutDate.getTime(),
        );

        let cellStatus: CalendarCellStatus;
        if (activeReservation) {
          cellStatus =
            activeReservation.status === ReservationStatus.EN_CURSO
              ? 'OCUPADA'
              : 'RESERVADA';
        } else if (room.status === RoomStatus.EN_MANTENIMIENTO) {
          cellStatus = 'MANTENIMIENTO';
        } else if (room.status === RoomStatus.EN_LIMPIEZA) {
          cellStatus = 'LIMPIEZA';
        } else {
          cellStatus = 'DISPONIBLE';
        }

        days.push({
          day,
          date: formatIsoDate(currentDay),
          status: cellStatus,
          reservation: activeReservation
            ? {
                id: activeReservation.id,
                code: activeReservation.code,
                status: activeReservation.status,
                guestName: activeReservation.user.fullName,
                checkInDate: formatIsoDate(activeReservation.checkInDate),
                checkOutDate: formatIsoDate(activeReservation.checkOutDate),
              }
            : null,
        });
      }

      return {
        roomId: room.id,
        number: room.number,
        floor: room.floor,
        operationalStatus: room.status,
        roomType: room.roomType,
        days,
      };
    });

    return {
      year,
      month,
      daysInMonth,
      rooms: rows,
    };
  }
}
