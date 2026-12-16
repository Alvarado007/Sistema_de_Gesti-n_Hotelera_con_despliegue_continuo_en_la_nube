import { IsOptional, IsString, IsUUID } from 'class-validator';

export class QuoteReservationDto {
  @IsUUID()
  roomId!: string;

  @IsString()
  checkIn!: string;

  @IsString()
  checkOut!: string;

  @IsOptional()
  @IsString()
  guestsCount?: string;
}
