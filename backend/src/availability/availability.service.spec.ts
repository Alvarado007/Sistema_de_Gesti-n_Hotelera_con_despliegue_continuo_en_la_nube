import { ReservationStatus, RoomStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { AvailabilityService } from './availability.service';

describe('AvailabilityService', () => {
  let service: AvailabilityService;
  let prismaMock: {
    room: {
      findMany: jest.Mock;
    };
  };

  beforeEach(() => {
    prismaMock = {
      room: {
        findMany: jest.fn(),
      },
    };
    service = new AvailabilityService(prismaMock as unknown as PrismaService);
  });

  it('returns available rooms excluding EN_MANTENIMIENTO and overlapping stays', async () => {
    prismaMock.room.findMany.mockResolvedValue([
      {
        id: 'room-1',
        number: '101',
        floor: 1,
        status: RoomStatus.DISPONIBLE,
        roomType: {
          id: 'rt-1',
          name: 'Maré Estándar',
          slug: 'mare-estandar',
          capacity: 2,
          basePrice: '240000.00',
          tint: '#1f4fa3',
          imageUrls: ['/images/hero.webp'],
        },
      },
    ]);

    const res = await service.findAvailableRooms({
      checkIn: '2026-12-20',
      checkOut: '2026-12-22',
      guests: 2,
    });

    expect(res.nights).toBe(2);
    expect(res.totalAvailable).toBe(1);
    expect(res.rooms[0].number).toBe('101');
  });

  it('builds a monthly occupancy calendar with daily cell states', async () => {
    prismaMock.room.findMany.mockResolvedValue([
      {
        id: 'room-1',
        number: '101',
        floor: 1,
        status: RoomStatus.DISPONIBLE,
        roomType: { id: 'rt-1', name: 'Maré Estándar', tint: '#1f4fa3' },
        reservations: [
          {
            id: 'res-1',
            code: 'HB-2026-0001',
            status: ReservationStatus.EN_CURSO,
            checkInDate: new Date(Date.UTC(2026, 11, 2)),
            checkOutDate: new Date(Date.UTC(2026, 11, 4)),
            user: { fullName: 'Clara Restrepo' },
          },
        ],
      },
      {
        id: 'room-2',
        number: '205',
        floor: 2,
        status: RoomStatus.EN_MANTENIMIENTO,
        roomType: { id: 'rt-2', name: 'Nortada Terraza', tint: '#e0a128' },
        reservations: [],
      },
    ]);

    const calendar = await service.getMonthlyCalendar({
      year: 2026,
      month: 12,
    });

    expect(calendar.daysInMonth).toBe(31);
    expect(calendar.rooms).toHaveLength(2);
    expect(calendar.rooms[0].days[0].status).toBe('DISPONIBLE');
    expect(calendar.rooms[0].days[1].status).toBe('OCUPADA');
    expect(calendar.rooms[0].days[2].status).toBe('OCUPADA');
    expect(calendar.rooms[0].days[3].status).toBe('DISPONIBLE');
    expect(calendar.rooms[1].days[0].status).toBe('MANTENIMIENTO');
  });
});
