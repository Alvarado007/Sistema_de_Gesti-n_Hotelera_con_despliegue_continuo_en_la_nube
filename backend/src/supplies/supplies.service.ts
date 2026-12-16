import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ReservationStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { RecordConsumptionDto } from './dto/record-consumption.dto';
import { UpdateSupplyDto } from './dto/update-supply.dto';
import { UpsertSupplyDto } from './dto/upsert-supply.dto';

@Injectable()
export class SuppliesService {
  constructor(private readonly prisma: PrismaService) {}

  async getRoomSupplies(roomId: string) {
    const room = await this.prisma.room.findUnique({
      where: { id: roomId },
      select: { id: true, number: true },
    });
    if (!room) {
      throw new NotFoundException('Habitación no encontrada');
    }

    const supplies = await this.prisma.roomSupply.findMany({
      where: { roomId },
      orderBy: [{ category: 'asc' }, { name: 'asc' }],
    });

    return {
      room,
      items: supplies.map((s) => ({
        ...s,
        unitPrice: Number(s.unitPrice),
        lowStock: s.quantity <= s.minThreshold,
      })),
    };
  }

  async getLowStockAlerts() {
    const supplies = await this.prisma.roomSupply.findMany({
      include: {
        room: {
          select: {
            id: true,
            number: true,
            floor: true,
            status: true,
          },
        },
      },
      orderBy: [{ room: { number: 'asc' } }, { name: 'asc' }],
    });

    return supplies
      .filter((item) => item.quantity <= item.minThreshold)
      .map((item) => ({
        id: item.id,
        roomId: item.roomId,
        roomNumber: item.room.number,
        floor: item.room.floor,
        roomStatus: item.room.status,
        name: item.name,
        category: item.category,
        quantity: item.quantity,
        minThreshold: item.minThreshold,
        unitPrice: Number(item.unitPrice),
      }));
  }

  async upsertRoomSupply(roomId: string, dto: UpsertSupplyDto) {
    const room = await this.prisma.room.findUnique({
      where: { id: roomId },
      select: { id: true },
    });
    if (!room) {
      throw new NotFoundException('Habitación no encontrada');
    }

    const normalizedName = dto.name.trim();
    const supply = await this.prisma.roomSupply.upsert({
      where: {
        roomId_name: {
          roomId,
          name: normalizedName,
        },
      },
      update: {
        category: dto.category,
        quantity: dto.quantity,
        ...(dto.minThreshold !== undefined
          ? { minThreshold: dto.minThreshold }
          : {}),
        ...(dto.unitPrice !== undefined ? { unitPrice: dto.unitPrice } : {}),
      },
      create: {
        roomId,
        name: normalizedName,
        category: dto.category,
        quantity: dto.quantity,
        minThreshold: dto.minThreshold ?? 2,
        unitPrice: dto.unitPrice ?? 0,
      },
    });

    return {
      ...supply,
      unitPrice: Number(supply.unitPrice),
      lowStock: supply.quantity <= supply.minThreshold,
    };
  }

  async updateSupply(supplyId: string, dto: UpdateSupplyDto) {
    const existing = await this.prisma.roomSupply.findUnique({
      where: { id: supplyId },
    });
    if (!existing) {
      throw new NotFoundException('Ítem de dotación no encontrado');
    }

    const updated = await this.prisma.roomSupply.update({
      where: { id: supplyId },
      data: {
        ...(dto.quantity !== undefined ? { quantity: dto.quantity } : {}),
        ...(dto.minThreshold !== undefined
          ? { minThreshold: dto.minThreshold }
          : {}),
        ...(dto.unitPrice !== undefined ? { unitPrice: dto.unitPrice } : {}),
      },
    });

    return {
      ...updated,
      unitPrice: Number(updated.unitPrice),
      lowStock: updated.quantity <= updated.minThreshold,
    };
  }

  async recordConsumption(dto: RecordConsumptionDto) {
    return this.prisma.$transaction(async (tx) => {
      const reservation = await tx.reservation.findUnique({
        where: { id: dto.reservationId },
      });

      if (!reservation) {
        throw new NotFoundException('Reserva no encontrada');
      }

      if (reservation.status !== ReservationStatus.EN_CURSO) {
        throw new BadRequestException(
          'Solo se pueden cargar consumos a una reserva EN_CURSO',
        );
      }

      const supply = await tx.roomSupply.findUnique({
        where: { id: dto.roomSupplyId },
      });

      if (!supply) {
        throw new NotFoundException('Ítem de dotación no encontrado');
      }

      if (supply.roomId !== reservation.roomId) {
        throw new BadRequestException(
          'El ítem de dotación no pertenece a la habitación de la reserva',
        );
      }

      if (supply.quantity < dto.quantity) {
        throw new BadRequestException(
          `Existencias insuficientes para ${supply.name} (disponible: ${supply.quantity})`,
        );
      }

      const updatedSupply = await tx.roomSupply.update({
        where: { id: supply.id },
        data: {
          quantity: { decrement: dto.quantity },
        },
      });

      const unitPrice = Number(supply.unitPrice);
      const totalPrice = Math.round(unitPrice * dto.quantity * 100) / 100;

      const consumption = await tx.minibarConsumption.create({
        data: {
          reservationId: reservation.id,
          roomSupplyId: supply.id,
          itemName: supply.name,
          quantity: dto.quantity,
          unitPrice,
          totalPrice,
        },
      });

      const updatedReservation = await tx.reservation.update({
        where: { id: reservation.id },
        data: {
          minibarTotal: { increment: totalPrice },
          totalAmount: { increment: totalPrice },
        },
      });

      return {
        consumption: {
          ...consumption,
          unitPrice: Number(consumption.unitPrice),
          totalPrice: Number(consumption.totalPrice),
        },
        reservation: {
          id: updatedReservation.id,
          code: updatedReservation.code,
          minibarTotal: Number(updatedReservation.minibarTotal),
          totalAmount: Number(updatedReservation.totalAmount),
        },
        supply: {
          ...updatedSupply,
          unitPrice: Number(updatedSupply.unitPrice),
          lowStock: updatedSupply.quantity <= updatedSupply.minThreshold,
        },
      };
    });
  }
}
