import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CreateRoomTypeDto {
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  name!: string;

  @IsOptional()
  @IsString()
  @MinLength(2)
  @MaxLength(100)
  slug?: string;

  @IsString()
  @MinLength(5)
  @MaxLength(1000)
  description!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  capacity!: number;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  basePrice!: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(5)
  sizeSqm?: number;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  viewDescription?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  tint?: string;

  @IsArray()
  @IsString({ each: true })
  amenities!: string[];

  @IsArray()
  @IsString({ each: true })
  imageUrls!: string[];

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
