import { IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

export class ChangeRoomDto {
  @IsUUID()
  targetRoomId!: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  reason?: string;
}
