import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateRoomTypeDto } from './dto/create-room-type.dto';
import { CreateRoomDto } from './dto/create-room.dto';
import { UpdateRoomStatusDto } from './dto/update-room-status.dto';
import { UpdateRoomTypeDto } from './dto/update-room-type.dto';
import { UpdateRoomDto } from './dto/update-room.dto';

function toSlug(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

@Injectable()
export class InventoryService {
  constructor(private readonly prisma: PrismaService) {}

  async listRoomTypes() {
    return this.prisma.roomType.findMany({
      include: {
        _count: { select: { rooms: true } },
      },
      orderBy: { basePrice: 'asc' },
    });
  }

  async getRoomType(id: string) {
    const roomType = await this.prisma.roomType.findUnique({
      where: { id },
      include: {
        rooms: { orderBy: { number: 'asc' } },
      },
    });
    if (!roomType) {
      throw new NotFoundException('Tipo de habitación no encontrado');
    }
    return roomType;
  }

  async createRoomType(dto: CreateRoomTypeDto) {
    const slug = dto.slug ? toSlug(dto.slug) : toSlug(dto.name);
    const conflict = await this.prisma.roomType.findFirst({
      where: {
        OR: [{ name: dto.name.trim() }, { slug }],
      },
      select: { id: true },
    });
    if (conflict) {
      throw new ConflictException(
        'Ya existe un tipo de habitación con ese nombre o slug',
      );
    }

    return this.prisma.roomType.create({
      data: {
        name: dto.name.trim(),
        slug,
        description: dto.description.trim(),
        capacity: dto.capacity,
        basePrice: dto.basePrice,
        sizeSqm: dto.sizeSqm ?? 30,
        viewDescription: dto.viewDescription?.trim() || null,
        tint: dto.tint?.trim() || '#1f4fa3',
        amenities: dto.amenities,
        imageUrls: dto.imageUrls,
        isActive: dto.isActive ?? true,
      },
    });
  }

  async updateRoomType(id: string, dto: UpdateRoomTypeDto) {
    await this.ensureRoomTypeExists(id);

    const normalizedName = dto.name?.trim();
    const normalizedSlug = dto.slug ? toSlug(dto.slug) : undefined;

    if (normalizedName || normalizedSlug) {
      const conflict = await this.prisma.roomType.findFirst({
        where: {
          id: { not: id },
          OR: [
            ...(normalizedName ? [{ name: normalizedName }] : []),
            ...(normalizedSlug ? [{ slug: normalizedSlug }] : []),
          ],
        },
        select: { id: true },
      });
      if (conflict) {
        throw new ConflictException(
          'Otro tipo de habitación ya usa ese nombre o slug',
        );
      }
    }

    return this.prisma.roomType.update({
      where: { id },
      data: {
        ...(normalizedName ? { name: normalizedName } : {}),
        ...(normalizedSlug ? { slug: normalizedSlug } : {}),
        ...(dto.description !== undefined
          ? { description: dto.description.trim() }
          : {}),
        ...(dto.capacity !== undefined ? { capacity: dto.capacity } : {}),
        ...(dto.basePrice !== undefined ? { basePrice: dto.basePrice } : {}),
        ...(dto.sizeSqm !== undefined ? { sizeSqm: dto.sizeSqm } : {}),
        ...(dto.viewDescription !== undefined
          ? { viewDescription: dto.viewDescription.trim() || null }
          : {}),
        ...(dto.tint !== undefined ? { tint: dto.tint.trim() } : {}),
        ...(dto.amenities !== undefined ? { amenities: dto.amenities } : {}),
        ...(dto.imageUrls !== undefined ? { imageUrls: dto.imageUrls } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      },
    });
  }

  async deleteRoomType(id: string) {
    await this.ensureRoomTypeExists(id);
    const roomsCount = await this.prisma.room.count({
      where: { roomTypeId: id },
    });
    if (roomsCount > 0) {
      throw new ConflictException(
        'No se puede eliminar un tipo de habitación que tiene habitaciones asociadas',
      );
    }

    return this.prisma.roomType.delete({ where: { id } });
  }

  async listRooms() {
    return this.prisma.room.findMany({
      include: {
        roomType: true,
      },
      orderBy: { number: 'asc' },
    });
  }

  async getRoom(id: string) {
    const room = await this.prisma.room.findUnique({
      where: { id },
      include: {
        roomType: true,
        supplies: { orderBy: { name: 'asc' } },
      },
    });
    if (!room) {
      throw new NotFoundException('Habitación no encontrada');
    }
    return room;
  }

  async createRoom(dto: CreateRoomDto) {
    await this.ensureRoomTypeExists(dto.roomTypeId);
    const normalizedNumber = dto.number.trim();
    const existing = await this.prisma.room.findUnique({
      where: { number: normalizedNumber },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException(
        `Ya existe la habitación número ${normalizedNumber}`,
      );
    }

    return this.prisma.room.create({
      data: {
        number: normalizedNumber,
        floor: dto.floor,
        roomTypeId: dto.roomTypeId,
        status: dto.status,
        notes: dto.notes?.trim() || null,
      },
      include: { roomType: true },
    });
  }

  async updateRoom(id: string, dto: UpdateRoomDto) {
    await this.ensureRoomExists(id);

    if (dto.roomTypeId) {
      await this.ensureRoomTypeExists(dto.roomTypeId);
    }

    const normalizedNumber = dto.number?.trim();
    if (normalizedNumber) {
      const conflict = await this.prisma.room.findFirst({
        where: { id: { not: id }, number: normalizedNumber },
        select: { id: true },
      });
      if (conflict) {
        throw new ConflictException(
          `Otra habitación ya tiene el número ${normalizedNumber}`,
        );
      }
    }

    return this.prisma.room.update({
      where: { id },
      data: {
        ...(normalizedNumber ? { number: normalizedNumber } : {}),
        ...(dto.floor !== undefined ? { floor: dto.floor } : {}),
        ...(dto.roomTypeId !== undefined ? { roomTypeId: dto.roomTypeId } : {}),
        ...(dto.status !== undefined ? { status: dto.status } : {}),
        ...(dto.notes !== undefined ? { notes: dto.notes.trim() || null } : {}),
      },
      include: { roomType: true },
    });
  }

  async updateRoomStatus(id: string, dto: UpdateRoomStatusDto) {
    await this.ensureRoomExists(id);

    return this.prisma.room.update({
      where: { id },
      data: {
        status: dto.status,
        ...(dto.notes !== undefined ? { notes: dto.notes.trim() || null } : {}),
      },
      include: { roomType: true },
    });
  }

  async deleteRoom(id: string) {
    await this.ensureRoomExists(id);
    const reservationsCount = await this.prisma.reservation.count({
      where: { roomId: id },
    });
    if (reservationsCount > 0) {
      throw new ConflictException(
        'No se puede eliminar una habitación con historial de reservas; colócala EN_MANTENIMIENTO',
      );
    }

    return this.prisma.room.delete({ where: { id } });
  }

  private async ensureRoomTypeExists(id: string): Promise<void> {
    const found = await this.prisma.roomType.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!found) {
      throw new NotFoundException('Tipo de habitación no encontrado');
    }
  }

  private async ensureRoomExists(id: string): Promise<void> {
    const found = await this.prisma.room.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!found) {
      throw new NotFoundException('Habitación no encontrada');
    }
  }
}
