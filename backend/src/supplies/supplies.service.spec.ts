import { BadRequestException, NotFoundException } from '@nestjs/common';
import { ReservationStatus, RoomStatus, SupplyCategory } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { SuppliesService } from './supplies.service';

describe('SuppliesService', () => {
  let service: SuppliesService;
  let txMock: {
    reservation: { findUnique: jest.Mock; update: jest.Mock };
    roomSupply: { findUnique: jest.Mock; update: jest.Mock };
    minibarConsumption: { create: jest.Mock };
  };
  let prismaMock: {
    $transaction: jest.Mock;
    room: { findUnique: jest.Mock };
    roomSupply: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
      upsert: jest.Mock;
      update: jest.Mock;
    };
  };

  beforeEach(() => {
    txMock = {
      reservation: { findUnique: jest.fn(), update: jest.fn() },
      roomSupply: { findUnique: jest.fn(), update: jest.fn() },
      minibarConsumption: { create: jest.fn() },
    };
    prismaMock = {
      $transaction: jest.fn((cb: (tx: typeof txMock) => unknown) => cb(txMock)),
      room: { findUnique: jest.fn() },
      roomSupply: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        upsert: jest.fn(),
        update: jest.fn(),
      },
    };
    service = new SuppliesService(prismaMock as unknown as PrismaService);
  });

  it('returns low-stock alerts when quantity <= minThreshold', async () => {
    prismaMock.roomSupply.findMany.mockResolvedValue([
      {
        id: 'sup-1',
        roomId: 'room-1',
        name: 'Agua mineral',
        category: SupplyCategory.MINIBAR,
        quantity: 1,
        minThreshold: 2,
        unitPrice: '8000',
        room: {
          id: 'room-1',
          number: '101',
          floor: 1,
          status: RoomStatus.DISPONIBLE,
        },
      },
      {
        id: 'sup-2',
        roomId: 'room-1',
        name: 'Toalla de baño',
        category: SupplyCategory.TOALLA,
        quantity: 4,
        minThreshold: 2,
        unitPrice: '0',
        room: {
          id: 'room-1',
          number: '101',
          floor: 1,
          status: RoomStatus.DISPONIBLE,
        },
      },
    ]);

    const alerts = await service.getLowStockAlerts();
    expect(alerts).toHaveLength(1);
    expect(alerts[0].name).toBe('Agua mineral');
    expect(alerts[0].roomNumber).toBe('101');
  });

  it('records minibar consumption, decrements stock, and updates reservation totals', async () => {
    txMock.reservation.findUnique.mockResolvedValue({
      id: 'res-1',
      roomId: 'room-1',
      status: ReservationStatus.EN_CURSO,
    });
    txMock.roomSupply.findUnique.mockResolvedValue({
      id: 'sup-1',
      roomId: 'room-1',
      name: 'Vino verde 375ml',
      quantity: 2,
      minThreshold: 1,
      unitPrice: '48000',
    });
    txMock.roomSupply.update.mockResolvedValue({
      id: 'sup-1',
      roomId: 'room-1',
      name: 'Vino verde 375ml',
      quantity: 1,
      minThreshold: 1,
      unitPrice: '48000',
    });
    txMock.minibarConsumption.create.mockResolvedValue({
      id: 'cons-1',
      itemName: 'Vino verde 375ml',
      quantity: 1,
      unitPrice: '48000',
      totalPrice: '48000',
    });
    txMock.reservation.update.mockResolvedValue({
      id: 'res-1',
      code: 'HB-2026-AAAAAA',
      minibarTotal: '48000',
      totalAmount: '288000',
    });

    const result = await service.recordConsumption({
      reservationId: 'res-1',
      roomSupplyId: 'sup-1',
      quantity: 1,
    });

    expect(result.consumption.totalPrice).toBe(48000);
    expect(result.reservation.minibarTotal).toBe(48000);
    expect(result.supply.lowStock).toBe(true);
  });

  it('rejects consumption if reservation is not EN_CURSO or stock is insufficient', async () => {
    txMock.reservation.findUnique.mockResolvedValue({
      id: 'res-1',
      roomId: 'room-1',
      status: ReservationStatus.CONFIRMADA,
    });

    await expect(
      service.recordConsumption({
        reservationId: 'res-1',
        roomSupplyId: 'sup-1',
        quantity: 1,
      }),
    ).rejects.toThrow(BadRequestException);

    txMock.reservation.findUnique.mockResolvedValue({
      id: 'res-1',
      roomId: 'room-1',
      status: ReservationStatus.EN_CURSO,
    });
    txMock.roomSupply.findUnique.mockResolvedValue({
      id: 'sup-1',
      roomId: 'room-1',
      name: 'Agua',
      quantity: 1,
      unitPrice: '8000',
    });

    await expect(
      service.recordConsumption({
        reservationId: 'res-1',
        roomSupplyId: 'sup-1',
        quantity: 3,
      }),
    ).rejects.toThrow(BadRequestException);
  });

  it('throws NotFoundException when room does not exist on getRoomSupplies', async () => {
    prismaMock.room.findUnique.mockResolvedValue(null);
    await expect(service.getRoomSupplies('missing')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('upserts and updates room supplies with lowStock flag', async () => {
    prismaMock.room.findUnique.mockResolvedValue({ id: 'room-1' });
    prismaMock.roomSupply.upsert.mockResolvedValue({
      id: 'sup-1',
      roomId: 'room-1',
      name: 'Kit dental',
      category: SupplyCategory.KIT_ASEO,
      quantity: 2,
      minThreshold: 2,
      unitPrice: '0',
    });

    const upserted = await service.upsertRoomSupply('room-1', {
      name: 'Kit dental',
      category: SupplyCategory.KIT_ASEO,
      quantity: 2,
      minThreshold: 2,
    });
    expect(upserted.lowStock).toBe(true);

    prismaMock.roomSupply.findUnique.mockResolvedValueOnce(null);
    await expect(
      service.updateSupply('missing', { quantity: 5 }),
    ).rejects.toThrow(NotFoundException);

    prismaMock.roomSupply.findUnique.mockResolvedValueOnce({ id: 'sup-1' });
    prismaMock.roomSupply.update.mockResolvedValue({
      id: 'sup-1',
      quantity: 5,
      minThreshold: 2,
      unitPrice: '0',
    });
    const updated = await service.updateSupply('sup-1', { quantity: 5 });
    expect(updated.lowStock).toBe(false);
  });
});
