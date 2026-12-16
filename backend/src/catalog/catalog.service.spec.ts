import { BadRequestException, NotFoundException } from '@nestjs/common';
import { RoomStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CatalogService } from './catalog.service';

describe('CatalogService', () => {
  let service: CatalogService;
  let prismaMock: {
    roomType: {
      findMany: jest.Mock;
      findFirst: jest.Mock;
    };
  };

  beforeEach(() => {
    prismaMock = {
      roomType: {
        findMany: jest.fn(),
        findFirst: jest.fn(),
      },
    };
    service = new CatalogService(prismaMock as unknown as PrismaService);
  });

  it('filters catalog excluding EN_MANTENIMIENTO rooms and mapping numeric prices', async () => {
    prismaMock.roomType.findMany.mockResolvedValue([
      {
        id: 'rt-1',
        name: 'Maré Estándar',
        slug: 'mare-estandar',
        description: 'Habitación luminosa',
        capacity: 2,
        basePrice: '240000.00',
        sizeSqm: 28,
        viewDescription: 'Jardín',
        tint: '#1f4fa3',
        amenities: ['Wi-Fi'],
        imageUrls: ['/images/hero.webp'],
        rooms: [
          { id: 'r-1', number: '101', floor: 1, status: RoomStatus.DISPONIBLE },
        ],
      },
    ]);

    const items = await service.getCatalog({
      checkIn: '2026-12-10',
      checkOut: '2026-12-13',
      guests: 2,
      minPrice: 100000,
      maxPrice: 300000,
    });

    expect(items).toHaveLength(1);
    expect(items[0].basePrice).toBe(240000);
    expect(items[0].availableRoomsCount).toBe(1);
    expect(items[0].nights).toBe(3);

    const firstCall = prismaMock.roomType.findMany.mock.calls[0] as [
      { include: { rooms: { where: { status: { not: RoomStatus } } } } },
    ];
    expect(firstCall[0].include.rooms.where.status).toEqual({
      not: RoomStatus.EN_MANTENIMIENTO,
    });
  });

  it('throws BadRequestException when only one date is provided or price range is inverted', async () => {
    await expect(service.getCatalog({ checkIn: '2026-12-10' })).rejects.toThrow(
      BadRequestException,
    );
    await expect(
      service.getCatalog({ minPrice: 500000, maxPrice: 100000 }),
    ).rejects.toThrow(BadRequestException);
    await expect(
      service.getCatalog({ checkIn: '2026-12-12', checkOut: '2026-12-10' }),
    ).rejects.toThrow(BadRequestException);
  });

  it('throws NotFoundException when room type detail does not exist', async () => {
    prismaMock.roomType.findFirst.mockResolvedValue(null);
    await expect(service.getRoomTypeDetail('no-existe')).rejects.toThrow(
      NotFoundException,
    );
  });
});
