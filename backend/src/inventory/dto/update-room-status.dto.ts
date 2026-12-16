import { RoomStatus } from '@prisma/client';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateRoomStatusDto {
  @IsEnum(RoomStatus)
  status!: RoomStatus;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  notes?: string;
}
