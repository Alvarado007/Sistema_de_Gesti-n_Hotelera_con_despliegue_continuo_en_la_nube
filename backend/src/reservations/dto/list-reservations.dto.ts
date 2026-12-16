import { ReservationStatus } from '@prisma/client';
import { IsEnum, IsOptional } from 'class-validator';

export class ListReservationsQueryDto {
  @IsOptional()
  @IsEnum(ReservationStatus)
  status?: ReservationStatus;
}
