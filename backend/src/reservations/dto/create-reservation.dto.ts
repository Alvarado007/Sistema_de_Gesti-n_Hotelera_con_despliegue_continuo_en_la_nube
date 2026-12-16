import { Type } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateReservationDto {
  @IsUUID()
  roomId!: string;

  @IsString()
  checkIn!: string;

  @IsString()
  checkOut!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  guestsCount!: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  specialRequests?: string;
}
