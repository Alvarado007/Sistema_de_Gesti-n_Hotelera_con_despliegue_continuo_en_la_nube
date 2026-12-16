import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma, ReservationStatus, Role, RoomStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ReservationsService } from './reservations.service';

describe('ReservationsService', () => {
  let service: ReservationsService;
  let txMock: {
    $queryRaw: jest.Mock;
    room: { findUnique: jest.Mock };
    reservation: {
      findFirst: jest.Mock;
      findUnique: jest.Mock;
      create: jest.Mock;
    };
  };
  let prismaMock: {
    $transaction: jest.Mock;
    room: { findUnique: jest.Mock };
    reservation: {
      findUnique: jest.Mock;
      findMany: jest.Mock;
      update: jest.Mock;
    };
  };
  let configMock: { get: jest.Mock };

  const futureDate = (daysAhead: number): string => {
    const now = new Date();
    const target = new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate() + daysAhead,
      ),
    );
    return target.toISOString().slice(0, 10);
  };

  beforeEach(() => {
    txMock = {
      $queryRaw: jest.fn().mockResolvedValue([{ id: 'room-1' }]),
      room: { findUnique: jest.fn() },
      reservation: {
        findFirst: jest.fn().mockResolvedValue(null),
        findUnique: jest.fn().mockResolvedValue(null),
        create: jest.fn(),
      },
    };
    prismaMock = {
      $transaction: jest.fn((cb: (tx: typeof txMock) => unknown) => cb(txMock)),
      room: { findUnique: jest.fn() },
      reservation: {
        findUnique: jest.fn(),
        findMany: jest.fn(),
        update: jest.fn(),
      },
    };
    configMock = {
      get: jest.fn((key: string) => {
        if (key === 'HIGH_SEASON_MONTHS') return '1,6,7,12';
        if (key === 'HIGH_SEASON_SURCHARGE_RATE') return '0.2';
        return undefined;
      }),
    };
    service = new ReservationsService(
      prismaMock as unknown as PrismaService,
      configMock as unknown as ConfigService,
    );
  });

  it('creates a reservation inside a serializable transaction with FOR UPDATE lock', async () => {
    txMock.room.findUnique.mockResolvedValue({
      id: 'room-1',
      number: '101',
      status: RoomStatus.DISPONIBLE,
      roomType: {
        id: 'rt-1',
        name: 'Maré Estándar',
        capacity: 2,
        basePrice: '240000',
        isActive: true,
      },
    });
    txMock.reservation.create.mockImplementation(
      ({ data }: { data: Record<string, unknown> }) =>
        Promise.resolve({ id: 'res-1', ...data }),
    );

    const checkIn = futureDate(10);
    const checkOut = futureDate(12);
    const created = await service.create('user-1', {
      roomId: 'room-1',
      checkIn,
      checkOut,
      guestsCount: 2,
    });

    expect(txMock.$queryRaw).toHaveBeenCalledTimes(1);
    expect(prismaMock.$transaction).toHaveBeenCalledWith(expect.any(Function), {
      isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
    });
    expect(created.code).toMatch(/^HB-\d{4}-[0-9A-F]{6}$/);
    expect(created.nights).toBe(2);
    expect(created.status).toBe(ReservationStatus.CONFIRMADA);
  });

  it('rejects overlapping reservation with 409 ConflictException', async () => {
    txMock.room.findUnique.mockResolvedValue({
      id: 'room-1',
      status: RoomStatus.DISPONIBLE,
      roomType: { capacity: 2, basePrice: '240000', isActive: true },
    });
    txMock.reservation.findFirst.mockResolvedValue({
      id: 'existing-res',
      code: 'HB-2026-AAAAAA',
    });

    await expect(
      service.create('user-1', {
        roomId: 'room-1',
        checkIn: futureDate(10),
        checkOut: futureDate(12),
        guestsCount: 2,
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('maps PostgreSQL serialization conflict (P2034) to 409 ConflictException', async () => {
    prismaMock.$transaction.mockRejectedValue({ code: 'P2034' });

    await expect(
      service.create('user-1', {
        roomId: 'room-1',
        checkIn: futureDate(10),
        checkOut: futureDate(12),
        guestsCount: 2,
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('rejects booking a room in EN_MANTENIMIENTO or exceeding capacity', async () => {
    txMock.room.findUnique.mockResolvedValue({
      id: 'room-205',
      status: RoomStatus.EN_MANTENIMIENTO,
      roomType: { capacity: 3, basePrice: '340000', isActive: true },
    });

    await expect(
      service.create('user-1', {
        roomId: 'room-205',
        checkIn: futureDate(5),
        checkOut: futureDate(7),
        guestsCount: 2,
      }),
    ).rejects.toThrow(BadRequestException);

    txMock.room.findUnique.mockResolvedValue({
      id: 'room-101',
      status: RoomStatus.DISPONIBLE,
      roomType: { capacity: 2, basePrice: '240000', isActive: true },
    });

    await expect(
      service.create('user-1', {
        roomId: 'room-101',
        checkIn: futureDate(5),
        checkOut: futureDate(7),
        guestsCount: 4,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('cancels free >= 48h before check-in and forbids cancelling other guests reservations', async () => {
    const checkInDate = new Date(Date.now() + 72 * 60 * 60 * 1000);
    prismaMock.reservation.findUnique.mockResolvedValue({
      id: 'res-1',
      userId: 'guest-1',
      status: ReservationStatus.CONFIRMADA,
      checkInDate,
      baseAmount: '480000',
      room: { roomType: { basePrice: '240000' } },
    });
    prismaMock.reservation.update.mockResolvedValue({
      id: 'res-1',
      status: ReservationStatus.CANCELADA,
      cancellationFee: 0,
    });

    await expect(
      service.cancel(
        'res-1',
        { id: 'guest-2', email: 'x@x.com', fullName: 'X', role: Role.HUESPED },
        {},
      ),
    ).rejects.toThrow(ForbiddenException);

    const res = await service.cancel(
      'res-1',
      { id: 'guest-1', email: 'g@x.com', fullName: 'G', role: Role.HUESPED },
      { reason: 'Cambio de planes' },
    );
    expect(res.cancellationPolicy.freeCancellation).toBe(true);
    expect(res.cancellationPolicy.cancellationFee).toBe(0);
  });

  it('rejects invalid state transitions (e.g., cancelling EN_CURSO)', async () => {
    prismaMock.reservation.findUnique.mockResolvedValue({
      id: 'res-1',
      userId: 'guest-1',
      status: ReservationStatus.EN_CURSO,
      checkInDate: new Date(),
      baseAmount: '240000',
      room: { roomType: { basePrice: '240000' } },
    });

    await expect(
      service.cancel(
        'res-1',
        { id: 'guest-1', email: 'g@x.com', fullName: 'G', role: Role.HUESPED },
        {},
      ),
    ).rejects.toThrow(BadRequestException);
  });
});
