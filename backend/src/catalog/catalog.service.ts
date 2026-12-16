import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, RoomStatus } from '@prisma/client';
import { parseDateRange } from '../common/date.utils';
import { BLOCKING_RESERVATION_STATUSES } from '../common/reservation.constants';
import { PrismaService } from '../prisma/prisma.service';
import { CatalogQueryDto } from './dto/catalog-query.dto';

export interface CatalogRoomSummary {
  id: string;
  number: string;
  floor: number;
  status: RoomStatus;
}

export interface CatalogRoomTypeItem {
  id: string;
  name: string;
  slug: string;
  description: string;
  capacity: number;
  basePrice: number;
  sizeSqm: number;
  viewDescription: string | null;
  tint: string;
  amenities: string[];
  imageUrls: string[];
  availableRoomsCount: number;
  availableRooms: CatalogRoomSummary[];
  nights: number | null;
}

@Injectable()
export class CatalogService {
  constructor(private readonly prisma: PrismaService) {}

  async getCatalog(query: CatalogQueryDto): Promise<CatalogRoomTypeItem[]> {
    if (
      (query.checkIn && !query.checkOut) ||
      (!query.checkIn && query.checkOut)
    ) {
      throw new BadRequestException(
        'Debes proporcionar tanto checkIn como checkOut para filtrar por fechas',
      );
    }

    if (
      query.minPrice !== undefined &&
      query.maxPrice !== undefined &&
      query.minPrice > query.maxPrice
    ) {
      throw new BadRequestException(
        'El precio mínimo (minPrice) no puede ser mayor al máximo (maxPrice)',
      );
    }

    const range =
      query.checkIn && query.checkOut
        ? parseDateRange(query.checkIn, query.checkOut)
        : null;

    const priceFilter: Prisma.DecimalFilter = {};
    if (query.minPrice !== undefined) priceFilter.gte = query.minPrice;
    if (query.maxPrice !== undefined) priceFilter.lte = query.maxPrice;

    const where: Prisma.RoomTypeWhereInput = {
      isActive: true,
      ...(query.guests !== undefined
        ? { capacity: { gte: query.guests } }
        : {}),
      ...(query.roomTypeId ? { id: query.roomTypeId } : {}),
      ...(query.roomTypeSlug ? { slug: query.roomTypeSlug.trim() } : {}),
      ...(query.minPrice !== undefined || query.maxPrice !== undefined
        ? { basePrice: priceFilter }
        : {}),
    };

    const roomTypes = await this.prisma.roomType.findMany({
      where,
      include: {
        rooms: {
          where: {
            status: { not: RoomStatus.EN_MANTENIMIENTO },
            ...(range
              ? {
                  reservations: {
                    none: {
                      status: { in: BLOCKING_RESERVATION_STATUSES },
                      checkInDate: { lt: range.checkOut },
                      checkOutDate: { gt: range.checkIn },
                    },
                  },
                }
              : {}),
          },
          select: {
            id: true,
            number: true,
            floor: true,
            status: true,
          },
          orderBy: { number: 'asc' },
        },
      },
      orderBy: { basePrice: 'asc' },
    });

    return roomTypes.map((rt) => ({
      id: rt.id,
      name: rt.name,
      slug: rt.slug,
      description: rt.description,
      capacity: rt.capacity,
      basePrice: Number(rt.basePrice),
      sizeSqm: rt.sizeSqm,
      viewDescription: rt.viewDescription,
      tint: rt.tint,
      amenities: rt.amenities,
      imageUrls: rt.imageUrls,
      availableRoomsCount: rt.rooms.length,
      availableRooms: rt.rooms,
      nights: range ? range.nights : null,
    }));
  }

  async getRoomTypeDetail(slugOrId: string): Promise<CatalogRoomTypeItem> {
    const isUuid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        slugOrId,
      );

    const roomType = await this.prisma.roomType.findFirst({
      where: {
        isActive: true,
        ...(isUuid ? { id: slugOrId } : { slug: slugOrId }),
      },
      include: {
        rooms: {
          where: { status: { not: RoomStatus.EN_MANTENIMIENTO } },
          select: {
            id: true,
            number: true,
            floor: true,
            status: true,
          },
          orderBy: { number: 'asc' },
        },
      },
    });

    if (!roomType) {
      throw new NotFoundException('Tipo de habitación no encontrado');
    }

    return {
      id: roomType.id,
      name: roomType.name,
      slug: roomType.slug,
      description: roomType.description,
      capacity: roomType.capacity,
      basePrice: Number(roomType.basePrice),
      sizeSqm: roomType.sizeSqm,
      viewDescription: roomType.viewDescription,
      tint: roomType.tint,
      amenities: roomType.amenities,
      imageUrls: roomType.imageUrls,
      availableRoomsCount: roomType.rooms.length,
      availableRooms: roomType.rooms,
      nights: null,
    };
  }
}
