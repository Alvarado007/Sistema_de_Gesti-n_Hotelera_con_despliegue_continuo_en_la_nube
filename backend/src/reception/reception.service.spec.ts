import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ReservationStatus, Role, RoomStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { ReceptionService } from './reception.service';

describe('ReceptionService', () => {
  let service: ReceptionService;
  let txMock: {
    $queryRaw: jest.Mock;
    reservation: {
      findUnique: jest.Mock;
      findFirst: jest.Mock;
      update: jest.Mock;
    };
    room: {
      findUnique: jest.Mock;
      update: jest.Mock;
    };
  };
  let prismaMock: {
    $transaction: jest.Mock;
    reservation: { findUnique: jest.Mock };
  };
  let configMock: { get: jest.Mock };

  beforeEach(() => {
    txMock = {
      $queryRaw: jest.fn().mockResolvedValue([]),
      reservation: {
        findUnique: jest.fn(),
        findFirst: jest.fn().mockResolvedValue(null),
        update: jest.fn(),
      },
      room: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
    };
    prismaMock = {
      $transaction: jest.fn((cb: (tx: typeof txMock) => unknown) => cb(txMock)),
      reservation: { findUnique: jest.fn() },
    };
    configMock = { get: jest.fn().mockReturnValue(undefined) };

    service = new ReceptionService(
      prismaMock as unknown as PrismaService,
      configMock as unknown as ConfigService,
    );
  });

  it('performs check-in: marks room OCUPADA and reservation EN_CURSO', async () => {
    txMock.reservation.findUnique.mockResolvedValue({
      id: 'res-1',
      roomId: 'room-1',
      status: ReservationStatus.CONFIRMADA,
      room: { id: 'room-1', status: RoomStatus.DISPONIBLE },
    });
    txMock.reservation.update.mockResolvedValue({
      id: 'res-1',
      status: ReservationStatus.EN_CURSO,
    });

    const result = await service.checkIn('res-1');
    expect(txMock.room.update).toHaveBeenCalledWith({
      where: { id: 'room-1' },
      data: { status: RoomStatus.OCUPADA },
    });
    expect(result.status).toBe(ReservationStatus.EN_CURSO);
  });

  it('performs check-out: marks room EN_LIMPIEZA and reservation FINALIZADA', async () => {
    txMock.reservation.findUnique.mockResolvedValue({
      id: 'res-1',
      roomId: 'room-1',
      status: ReservationStatus.EN_CURSO,
      room: { id: 'room-1', status: RoomStatus.OCUPADA },
    });
    txMock.reservation.update.mockResolvedValue({
      id: 'res-1',
      status: ReservationStatus.FINALIZADA,
    });

    const result = await service.checkOut('res-1');
    expect(txMock.room.update).toHaveBeenCalledWith({
      where: { id: 'room-1' },
      data: { status: RoomStatus.EN_LIMPIEZA },
    });
    expect(result.status).toBe(ReservationStatus.FINALIZADA);
  });

  it('performs change-room on EN_CURSO stay, updating room statuses and totals', async () => {
    txMock.reservation.findUnique.mockResolvedValue({
      id: 'res-1',
      roomId: 'room-1',
      status: ReservationStatus.EN_CURSO,
      guestsCount: 2,
      checkInDate: new Date(Date.UTC(2026, 4, 10)),
      checkOutDate: new Date(Date.UTC(2026, 4, 12)),
      minibarTotal: '20000',
      specialRequests: null,
      room: { id: 'room-1', status: RoomStatus.OCUPADA },
    });
    txMock.room.findUnique.mockResolvedValue({
      id: 'room-2',
      status: RoomStatus.DISPONIBLE,
      roomType: {
        id: 'rt-2',
        capacity: 3,
        basePrice: '340000',
        isActive: true,
      },
    });
    txMock.reservation.update.mockImplementation(
      ({ data }: { data: Record<string, unknown> }) =>
        Promise.resolve({ id: 'res-1', ...data }),
    );

    const updated = await service.changeRoom('res-1', {
      targetRoomId: 'room-2',
      reason: 'Upgrade solicitado',
    });

    expect(updated.roomId).toBe('room-2');
    expect(updated.totalAmount).toBe(700000); // 2 * 340000 + 20000 minibar
    expect(txMock.room.update).toHaveBeenCalledTimes(2);
  });

  it('rejects check-in on maintenance room or invalid status', async () => {
    txMock.reservation.findUnique.mockResolvedValue({
      id: 'res-1',
      roomId: 'room-1',
      status: ReservationStatus.CONFIRMADA,
      room: { id: 'room-1', status: RoomStatus.EN_MANTENIMIENTO },
    });
    await expect(service.checkIn('res-1')).rejects.toThrow(ConflictException);

    txMock.reservation.findUnique.mockResolvedValue({
      id: 'res-1',
      roomId: 'room-1',
      status: ReservationStatus.FINALIZADA,
      room: { id: 'room-1', status: RoomStatus.DISPONIBLE },
    });
    await expect(service.checkIn('res-1')).rejects.toThrow(BadRequestException);
  });

  it('generates valid PDF buffer for authorized user and forbids other guests', async () => {
    prismaMock.reservation.findUnique.mockResolvedValue({
      id: 'res-1',
      code: 'HB-2026-PDF001',
      status: ReservationStatus.FINALIZADA,
      userId: 'guest-1',
      createdAt: new Date('2026-12-01T10:00:00Z'),
      checkedInAt: new Date('2026-12-10T15:00:00Z'),
      checkedOutAt: new Date('2026-12-12T11:00:00Z'),
      checkInDate: new Date(Date.UTC(2026, 11, 10)),
      checkOutDate: new Date(Date.UTC(2026, 11, 12)),
      nights: 2,
      guestsCount: 2,
      baseAmount: '480000',
      highSeasonSurcharge: '96000',
      minibarTotal: '48000',
      cancellationFee: '0',
      totalAmount: '624000',
      user: {
        fullName: 'Clara Restrepo',
        email: 'huesped@hotelbahia.com',
        phone: '+57 310 555 0103',
        documentId: 'CC-1001001003',
      },
      room: {
        number: '101',
        floor: 1,
        roomType: { name: 'Maré Estándar', basePrice: '240000' },
      },
      consumptions: [
        {
          itemName: 'Vino verde portugués 375ml',
          quantity: 1,
          unitPrice: '48000',
          totalPrice: '48000',
          consumedAt: new Date('2026-12-11T19:00:00Z'),
        },
      ],
    });

    await expect(
      service.generateInvoicePdf('res-1', {
        id: 'other-guest',
        email: 'other@test.com',
        fullName: 'Other',
        role: Role.HUESPED,
      }),
    ).rejects.toThrow(ForbiddenException);

    const pdf = await service.generateInvoicePdf('res-1', {
      id: 'rec-1',
      email: 'recepcion@hotelbahia.com',
      fullName: 'Tomás',
      role: Role.RECEPCIONISTA,
    });

    expect(pdf.filename).toBe('cuenta-HB-2026-PDF001.pdf');
    expect(pdf.buffer.subarray(0, 5).toString('utf8')).toBe('%PDF-');
  });
});
