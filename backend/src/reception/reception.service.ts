import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma, ReservationStatus, Role, RoomStatus } from '@prisma/client';
import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator';
import { BLOCKING_RESERVATION_STATUSES } from '../common/reservation.constants';
import { PrismaService } from '../prisma/prisma.service';
import {
  calculateStayPricing,
  parseHighSeasonMonths,
} from '../reservations/pricing.utils';
import { ChangeRoomDto } from './dto/change-room.dto';
import { generateInvoicePdfBuffer } from './invoice-pdf.generator';

@Injectable()
export class ReceptionService {
  private readonly highSeasonMonths: number[];
  private readonly highSeasonSurchargeRate: number;

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {
    this.highSeasonMonths = parseHighSeasonMonths(
      this.configService.get<string>('HIGH_SEASON_MONTHS'),
    );
    const rawRate = Number(
      this.configService.get<string>('HIGH_SEASON_SURCHARGE_RATE') ?? '0.2',
    );
    this.highSeasonSurchargeRate =
      Number.isFinite(rawRate) && rawRate >= 0 ? rawRate : 0.2;
  }

  async checkIn(reservationId: string) {
    return this.prisma.$transaction(async (tx) => {
      const reservation = await tx.reservation.findUnique({
        where: { id: reservationId },
        include: { room: { include: { roomType: true } } },
      });

      if (!reservation) {
        throw new NotFoundException('Reserva no encontrada');
      }

      if (reservation.status !== ReservationStatus.CONFIRMADA) {
        throw new BadRequestException(
          `Solo se puede hacer check-in a reservas en estado CONFIRMADA (estado actual: ${reservation.status})`,
        );
      }

      if (reservation.room.status === RoomStatus.EN_MANTENIMIENTO) {
        throw new ConflictException(
          'La habitación asignada está en mantenimiento; realiza un cambio de habitación primero',
        );
      }

      if (reservation.room.status === RoomStatus.OCUPADA) {
        throw new ConflictException(
          'La habitación asignada figura actualmente como OCUPADA',
        );
      }

      await tx.room.update({
        where: { id: reservation.roomId },
        data: { status: RoomStatus.OCUPADA },
      });

      return tx.reservation.update({
        where: { id: reservationId },
        data: {
          status: ReservationStatus.EN_CURSO,
          checkedInAt: new Date(),
        },
        include: {
          user: {
            select: { id: true, fullName: true, email: true, documentId: true },
          },
          room: { include: { roomType: true } },
        },
      });
    });
  }

  async checkOut(reservationId: string) {
    return this.prisma.$transaction(async (tx) => {
      const reservation = await tx.reservation.findUnique({
        where: { id: reservationId },
        include: { room: true },
      });

      if (!reservation) {
        throw new NotFoundException('Reserva no encontrada');
      }

      if (reservation.status !== ReservationStatus.EN_CURSO) {
        throw new BadRequestException(
          `Solo se puede hacer check-out a reservas EN_CURSO (estado actual: ${reservation.status})`,
        );
      }

      await tx.room.update({
        where: { id: reservation.roomId },
        data: { status: RoomStatus.EN_LIMPIEZA },
      });

      return tx.reservation.update({
        where: { id: reservationId },
        data: {
          status: ReservationStatus.FINALIZADA,
          checkedOutAt: new Date(),
        },
        include: {
          user: {
            select: { id: true, fullName: true, email: true, documentId: true },
          },
          room: { include: { roomType: true } },
          consumptions: true,
        },
      });
    });
  }

  async changeRoom(reservationId: string, dto: ChangeRoomDto) {
    return this.prisma.$transaction(
      async (tx) => {
        const reservation = await tx.reservation.findUnique({
          where: { id: reservationId },
          include: { room: true },
        });

        if (!reservation) {
          throw new NotFoundException('Reserva no encontrada');
        }

        if (
          reservation.status !== ReservationStatus.CONFIRMADA &&
          reservation.status !== ReservationStatus.EN_CURSO
        ) {
          throw new BadRequestException(
            'Solo se puede cambiar de habitación en reservas CONFIRMADA o EN_CURSO',
          );
        }

        if (dto.targetRoomId === reservation.roomId) {
          throw new BadRequestException(
            'La habitación destino debe ser diferente a la actual',
          );
        }

        await tx.$queryRaw`SELECT id FROM "Room" WHERE id IN (${reservation.roomId}, ${dto.targetRoomId}) FOR UPDATE`;

        const targetRoom = await tx.room.findUnique({
          where: { id: dto.targetRoomId },
          include: { roomType: true },
        });

        if (!targetRoom) {
          throw new NotFoundException('Habitación destino no encontrada');
        }

        if (
          targetRoom.status === RoomStatus.EN_MANTENIMIENTO ||
          !targetRoom.roomType.isActive
        ) {
          throw new BadRequestException(
            'La habitación destino está en mantenimiento o inactiva',
          );
        }

        if (
          reservation.status === ReservationStatus.EN_CURSO &&
          targetRoom.status === RoomStatus.OCUPADA
        ) {
          throw new ConflictException(
            'La habitación destino está ocupada en este momento',
          );
        }

        if (reservation.guestsCount > targetRoom.roomType.capacity) {
          throw new BadRequestException(
            `La habitación destino solo admite ${targetRoom.roomType.capacity} huéspedes`,
          );
        }

        const overlapping = await tx.reservation.findFirst({
          where: {
            id: { not: reservation.id },
            roomId: targetRoom.id,
            status: { in: BLOCKING_RESERVATION_STATUSES },
            checkInDate: { lt: reservation.checkOutDate },
            checkOutDate: { gt: reservation.checkInDate },
          },
          select: { id: true },
        });

        if (overlapping) {
          throw new ConflictException(
            'La habitación destino ya tiene otra reserva activa en esas fechas',
          );
        }

        const pricing = calculateStayPricing({
          checkIn: reservation.checkInDate,
          checkOut: reservation.checkOutDate,
          nightlyRate: Number(targetRoom.roomType.basePrice),
          highSeasonMonths: this.highSeasonMonths,
          highSeasonSurchargeRate: this.highSeasonSurchargeRate,
        });

        const minibarTotal = Number(reservation.minibarTotal);
        const newTotal =
          Math.round((pricing.totalAmount + minibarTotal) * 100) / 100;

        if (reservation.status === ReservationStatus.EN_CURSO) {
          await tx.room.update({
            where: { id: reservation.roomId },
            data: { status: RoomStatus.EN_LIMPIEZA },
          });
          await tx.room.update({
            where: { id: targetRoom.id },
            data: { status: RoomStatus.OCUPADA },
          });
        }

        return tx.reservation.update({
          where: { id: reservation.id },
          data: {
            roomId: targetRoom.id,
            baseAmount: pricing.baseAmount,
            highSeasonSurcharge: pricing.highSeasonSurcharge,
            totalAmount: newTotal,
            ...(dto.reason
              ? {
                  specialRequests: [
                    reservation.specialRequests,
                    `Cambio de habitación: ${dto.reason.trim()}`,
                  ]
                    .filter(Boolean)
                    .join(' | '),
                }
              : {}),
          },
          include: {
            user: {
              select: {
                id: true,
                fullName: true,
                email: true,
                documentId: true,
              },
            },
            room: { include: { roomType: true } },
            consumptions: true,
          },
        });
      },
      {
        isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
      },
    );
  }

  async generateInvoicePdf(
    reservationId: string,
    user: AuthenticatedUser,
  ): Promise<{ filename: string; buffer: Buffer }> {
    const reservation = await this.prisma.reservation.findUnique({
      where: { id: reservationId },
      include: {
        user: true,
        room: { include: { roomType: true } },
        consumptions: { orderBy: { consumedAt: 'asc' } },
      },
    });

    if (!reservation) {
      throw new NotFoundException('Reserva no encontrada');
    }

    if (user.role === Role.HUESPED && reservation.userId !== user.id) {
      throw new ForbiddenException(
        'No tienes permiso para descargar la cuenta de otra reserva',
      );
    }

    const buffer = await generateInvoicePdfBuffer({
      code: reservation.code,
      status: reservation.status,
      createdAt: reservation.createdAt,
      checkedInAt: reservation.checkedInAt,
      checkedOutAt: reservation.checkedOutAt,
      checkInDate: reservation.checkInDate,
      checkOutDate: reservation.checkOutDate,
      nights: reservation.nights,
      guestsCount: reservation.guestsCount,
      baseAmount: Number(reservation.baseAmount),
      highSeasonSurcharge: Number(reservation.highSeasonSurcharge),
      minibarTotal: Number(reservation.minibarTotal),
      cancellationFee: Number(reservation.cancellationFee),
      totalAmount: Number(reservation.totalAmount),
      guest: {
        fullName: reservation.user.fullName,
        email: reservation.user.email,
        phone: reservation.user.phone,
        documentId: reservation.user.documentId,
      },
      room: {
        number: reservation.room.number,
        floor: reservation.room.floor,
        roomTypeName: reservation.room.roomType.name,
        nightlyRate: Number(reservation.room.roomType.basePrice),
      },
      consumptions: reservation.consumptions.map((c) => ({
        itemName: c.itemName,
        quantity: c.quantity,
        unitPrice: Number(c.unitPrice),
        totalPrice: Number(c.totalPrice),
        consumedAt: c.consumedAt,
      })),
    });

    return {
      filename: `cuenta-${reservation.code}.pdf`,
      buffer,
    };
  }
}
