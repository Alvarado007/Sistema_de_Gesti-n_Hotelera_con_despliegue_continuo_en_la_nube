import { ConflictException, NotFoundException } from '@nestjs/common';
import { RoomStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { InventoryService } from './inventory.service';

describe('InventoryService', () => {
  let service: InventoryService;
  let prismaMock: {
    roomType: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
      findFirst: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
    };
    room: {
      findMany: jest.Mock;
      findUnique: jest.Mock;
      findFirst: jest.Mock;
      create: jest.Mock;
      update: jest.Mock;
      delete: jest.Mock;
      count: jest.Mock;
    };
    reservation: {
      count: jest.Mock;
    };
  };

  beforeEach(() => {
    prismaMock = {
      roomType: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
      },
      room: {
        findMany: jest.fn(),
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        count: jest.fn(),
      },
      reservation: {
        count: jest.fn(),
      },
    };
    service = new InventoryService(prismaMock as unknown as PrismaService);
  });

  it('creates a room type with generated slug when not provided', async () => {
    prismaMock.roomType.findFirst.mockResolvedValue(null);
    prismaMock.roomType.create.mockImplementation(
      ({ data }: { data: { name: string; slug: string } }) =>
        Promise.resolve({ id: 'rt-1', ...data }),
    );

    const created = await service.createRoomType({
      name: 'Bahía Deluxe',
      description: 'Vista al océano',
      capacity: 2,
      basePrice: 300000,
      amenities: ['Wi-Fi'],
      imageUrls: ['/images/hero.webp'],
    });

    expect(created.slug).toBe('bahia-deluxe');
  });

  it('throws ConflictException when creating duplicate room number', async () => {
    prismaMock.roomType.findUnique.mockResolvedValue({ id: 'rt-1' });
    prismaMock.room.findUnique.mockResolvedValue({ id: 'room-1' });

    await expect(
      service.createRoom({
        number: '101',
        floor: 1,
        roomTypeId: 'rt-1',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('updates operational status to EN_MANTENIMIENTO', async () => {
    prismaMock.room.findUnique.mockResolvedValue({ id: 'room-1' });
    prismaMock.room.update.mockResolvedValue({
      id: 'room-1',
      number: '101',
      status: RoomStatus.EN_MANTENIMIENTO,
    });

    const updated = await service.updateRoomStatus('room-1', {
      status: RoomStatus.EN_MANTENIMIENTO,
      notes: 'Pintura de arco',
    });

    expect(updated.status).toBe(RoomStatus.EN_MANTENIMIENTO);
  });

  it('prevents deleting a room that has reservations', async () => {
    prismaMock.room.findUnique.mockResolvedValue({ id: 'room-1' });
    prismaMock.reservation.count.mockResolvedValue(2);

    await expect(service.deleteRoom('room-1')).rejects.toThrow(
      ConflictException,
    );
  });

  it('throws NotFoundException for non-existent room', async () => {
    prismaMock.room.findUnique.mockResolvedValue(null);
    await expect(service.getRoom('missing-id')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('updates and deletes room types and rooms when valid', async () => {
    prismaMock.roomType.findUnique.mockResolvedValue({ id: 'rt-1' });
    prismaMock.roomType.findFirst.mockResolvedValue(null);
    prismaMock.roomType.update.mockResolvedValue({
      id: 'rt-1',
      name: 'Renamed',
    });
    const updatedRt = await service.updateRoomType('rt-1', {
      name: 'Renamed',
      basePrice: 260000,
    });
    expect(updatedRt.name).toBe('Renamed');

    prismaMock.room.count.mockResolvedValueOnce(1);
    await expect(service.deleteRoomType('rt-1')).rejects.toThrow(
      ConflictException,
    );
    prismaMock.room.count.mockResolvedValueOnce(0);
    prismaMock.roomType.delete.mockResolvedValue({ id: 'rt-1' });
    await expect(service.deleteRoomType('rt-1')).resolves.toEqual({
      id: 'rt-1',
    });

    prismaMock.room.findUnique.mockResolvedValue({ id: 'room-1' });
    prismaMock.room.findFirst.mockResolvedValue(null);
    prismaMock.room.update.mockResolvedValue({ id: 'room-1', number: '109' });
    const updatedRoom = await service.updateRoom('room-1', {
      number: '109',
      floor: 2,
    });
    expect(updatedRoom.number).toBe('109');

    prismaMock.reservation.count.mockResolvedValueOnce(0);
    prismaMock.room.delete.mockResolvedValue({ id: 'room-1' });
    await expect(service.deleteRoom('room-1')).resolves.toEqual({
      id: 'room-1',
    });
  });
});
