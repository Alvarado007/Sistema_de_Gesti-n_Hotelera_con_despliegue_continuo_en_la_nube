import { Type } from 'class-transformer';
import { IsInt, IsUUID, Min } from 'class-validator';

export class RecordConsumptionDto {
  @IsUUID()
  reservationId!: string;

  @IsUUID()
  roomSupplyId!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  quantity!: number;
}
