import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma, ReservationStatus, Role, RoomStatus } from '@prisma/client';
import { randomBytes } from 'crypto';
import type { AuthenticatedUser } from '../auth/decorators/current-user.decorator';
import { formatIsoDate, parseDateRange } from '../common/date.utils';
import { BLOCKING_RESERVATION_STATUSES } from '../common/reservation.constants';
import { PrismaService } from '../prisma/prisma.service';
import { CancelReservationDto } from './dto/cancel-reservation.dto';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { ListReservationsQueryDto } from './dto/list-reservations.dto';
import { QuoteReservationDto } from './dto/quote-reservation.dto';
import {
  calculateCancellationFee,
  calculateStayPricing,
  parseHighSeasonMonths,
} from './pricing.utils';

export const ALLOWED_RESERVATION_TRANSITIONS: Record<
  ReservationStatus,
  ReservationStatus[]
> = {
  [ReservationStatus.PENDIENTE]: [
    ReservationStatus.CONFIRMADA,
    ReservationStatus.CANCELADA,
  ],
  [ReservationStatus.CONFIRMADA]: [
    ReservationStatus.EN_CURSO,
    ReservationStatus.CANCELADA,
  ],
  [ReservationStatus.EN_CURSO]: [ReservationStatus.FINALIZADA],
  [ReservationStatus.FINALIZADA]: [],
  [ReservationStatus.CANCELADA]: [],
};

@Injectable()
export class ReservationsService {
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

  async quote(dto: QuoteReservationDto) {
    const { checkIn, checkOut } = parseDateRange(dto.checkIn, dto.checkOut);
    this.ensureNotPastCheckIn(checkIn);

    const room = await this.prisma.room.findUnique({
      where: { id: dto.roomId },
      include: { roomType: true },
    });

    if (!room) {
      throw new NotFoundException('Habitación no encontrada');
    }

    if (
      room.status === RoomStatus.EN_MANTENIMIENTO ||
      !room.roomType.isActive
    ) {
      throw new BadRequestException(
        'La habitación no está disponible para reservas',
      );
    }

    if (dto.guestsCount) {
      const guests = Number(dto.guestsCount);
      if (Number.isInteger(guests) && guests > room.roomType.capacity) {
        throw new BadRequestException(
          `La capacidad máxima de esta habitación es de ${room.roomType.capacity} huéspedes`,
        );
      }
    }

    const pricing = calculateStayPricing({
      checkIn,
      checkOut,
      nightlyRate: Number(room.roomType.basePrice),
      highSeasonMonths: this.highSeasonMonths,
      highSeasonSurchargeRate: this.highSeasonSurchargeRate,
    });

    return {
      roomId: room.id,
      roomNumber: room.number,
      roomTypeName: room.roomType.name,
      capacity: room.roomType.capacity,
      checkIn: formatIsoDate(checkIn),
      checkOut: formatIsoDate(checkOut),
      ...pricing,
    };
  }

  async create(userId: string, dto: CreateReservationDto) {
    const { checkIn, checkOut } = parseDateRange(dto.checkIn, dto.checkOut);
    this.ensureNotPastCheckIn(checkIn);

    try {
      return await this.prisma.$transaction(
        async (tx) => {
          // Pessimistic row lock serializes concurrent bookings targeting the same room.
          await tx.$queryRaw`SELECT id FROM "Room" WHERE id = ${dto.roomId} FOR UPDATE`;

          const room = await tx.room.findUnique({
            where: { id: dto.roomId },
            include: { roomType: true },
          });

          if (!room) {
            throw new NotFoundException('Habitación no encontrada');
          }

          if (
            room.status === RoomStatus.EN_MANTENIMIENTO ||
            !room.roomType.isActive
          ) {
            throw new BadRequestException(
              'La habitación se encuentra en mantenimiento y no puede reservarse',
            );
          }

          if (dto.guestsCount > room.roomType.capacity) {
            throw new BadRequestException(
              `El número de huéspedes (${dto.guestsCount}) supera la capacidad máxima (${room.roomType.capacity})`,
            );
          }

          const overlapping = await tx.reservation.findFirst({
            where: {
              roomId: dto.roomId,
              status: { in: BLOCKING_RESERVATION_STATUSES },
              checkInDate: { lt: checkOut },
              checkOutDate: { gt: checkIn },
            },
            select: { id: true, code: true },
          });

          if (overlapping) {
            throw new ConflictException(
              'La habitación ya cuenta con una reserva activa en las fechas seleccionadas',
            );
          }

          const pricing = calculateStayPricing({
            checkIn,
            checkOut,
            nightlyRate: Number(room.roomType.basePrice),
            highSeasonMonths: this.highSeasonMonths,
            highSeasonSurchargeRate: this.highSeasonSurchargeRate,
          });

          const code = await this.generateUniqueCode(
            tx,
            checkIn.getUTCFullYear(),
          );

          return tx.reservation.create({
            data: {
              code,
              userId,
              roomId: dto.roomId,
              checkInDate: checkIn,
              checkOutDate: checkOut,
              guestsCount: dto.guestsCount,
              nights: pricing.nights,
              baseAmount: pricing.baseAmount,
              highSeasonSurcharge: pricing.highSeasonSurcharge,
              totalAmount: pricing.totalAmount,
              status: ReservationStatus.CONFIRMADA,
              specialRequests: dto.specialRequests?.trim() || null,
            },
            include: {
              room: { include: { roomType: true } },
            },
          });
        },
        {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        },
      );
    } catch (error) {
      if (this.isSerializationConflict(error)) {
        throw new ConflictException(
          'Conflicto de concurrencia: la habitación fue reservada simultáneamente',
        );
      }
      throw error;
    }
  }

  async findMyReservations(userId: string, query: ListReservationsQueryDto) {
    return this.prisma.reservation.findMany({
      where: {
        userId,
        ...(query.status ? { status: query.status } : {}),
      },
      include: {
        room: { include: { roomType: true } },
        consumptions: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findAll(query: ListReservationsQueryDto) {
    return this.prisma.reservation.findMany({
      where: {
        ...(query.status ? { status: query.status } : {}),
      },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            phone: true,
            documentId: true,
          },
        },
        room: { include: { roomType: true } },
        consumptions: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string, user: AuthenticatedUser) {
    const reservation = await this.prisma.reservation.findUnique({
      where: { id },
      include: {
        user: {
          select: {
            id: true,
            fullName: true,
            email: true,
            phone: true,
            documentId: true,
          },
        },
        room: { include: { roomType: true } },
        consumptions: true,
      },
    });

    if (!reservation) {
      throw new NotFoundException('Reserva no encontrada');
    }

    if (user.role === Role.HUESPED && reservation.userId !== user.id) {
      throw new ForbiddenException('No tienes acceso a esta reserva');
    }

    return reservation;
  }

  async confirm(id: string) {
    const reservation = await this.prisma.reservation.findUnique({
      where: { id },
    });
    if (!reservation) {
      throw new NotFoundException('Reserva no encontrada');
    }

    this.assertTransition(reservation.status, ReservationStatus.CONFIRMADA);

    return this.prisma.reservation.update({
      where: { id },
      data: { status: ReservationStatus.CONFIRMADA },
      include: { room: { include: { roomType: true } } },
    });
  }

  async cancel(id: string, user: AuthenticatedUser, dto: CancelReservationDto) {
    const reservation = await this.prisma.reservation.findUnique({
      where: { id },
      include: { room: { include: { roomType: true } } },
    });

    if (!reservation) {
      throw new NotFoundException('Reserva no encontrada');
    }

    if (user.role === Role.HUESPED && reservation.userId !== user.id) {
      throw new ForbiddenException(
        'No puedes cancelar la reserva de otro huésped',
      );
    }

    this.assertTransition(reservation.status, ReservationStatus.CANCELADA);

    const policy = calculateCancellationFee(
      reservation.checkInDate,
      Number(reservation.room.roomType.basePrice),
      Number(reservation.baseAmount),
    );

    const updated = await this.prisma.reservation.update({
      where: { id },
      data: {
        status: ReservationStatus.CANCELADA,
        cancelledAt: new Date(),
        cancellationReason: dto.reason?.trim() || null,
        cancellationFee: policy.cancellationFee,
      },
      include: { room: { include: { roomType: true } } },
    });

    return {
      reservation: updated,
      cancellationPolicy: policy,
    };
  }

  assertTransition(
    current: ReservationStatus,
    target: ReservationStatus,
  ): void {
    const allowed = ALLOWED_RESERVATION_TRANSITIONS[current] ?? [];
    if (!allowed.includes(target)) {
      throw new BadRequestException(
        `Transición de estado inválida: ${current} → ${target}`,
      );
    }
  }

  private ensureNotPastCheckIn(checkIn: Date): void {
    const now = new Date();
    const todayUtc = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
    );
    if (checkIn.getTime() < todayUtc.getTime()) {
      throw new BadRequestException(
        'La fecha de check-in no puede ser anterior al día actual',
      );
    }
  }

  private async generateUniqueCode(
    tx: Prisma.TransactionClient,
    year: number,
  ): Promise<string> {
    for (let attempt = 0; attempt < 5; attempt++) {
      const suffix = randomBytes(3).toString('hex').toUpperCase();
      const code = `HB-${year}-${suffix}`;
      const existing = await tx.reservation.findUnique({
        where: { code },
        select: { id: true },
      });
      if (!existing) {
        return code;
      }
    }
    throw new ConflictException(
      'No fue posible generar un código único de reserva, intenta nuevamente',
    );
  }

  private isSerializationConflict(error: unknown): boolean {
    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      return error.code === 'P2034';
    }
    if (typeof error === 'object' && error !== null && 'code' in error) {
      const code = (error as { code?: unknown }).code;
      return code === '40001' || code === 'P2034';
    }
    return false;
  }
}
