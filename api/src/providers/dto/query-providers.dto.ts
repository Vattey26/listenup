import { Transform, Type } from 'class-transformer';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';
import { DELIVERIES, PROVIDER_TYPES } from '../entities/provider.entity.js';

export class QueryProvidersDto {
  @IsOptional() @IsString() search?: string;
  @IsOptional() @IsString() province?: string;
  @IsOptional() @IsString() language?: string;
  @IsOptional() @IsIn(PROVIDER_TYPES) type?: (typeof PROVIDER_TYPES)[number];

  @IsOptional()
  @Transform(({ value }) =>
    value === 'true' ? true : value === 'false' ? false : value,
  )
  @IsBoolean()
  free?: boolean;

  @IsOptional() @IsIn(DELIVERIES) delivery?: (typeof DELIVERIES)[number];

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(50)
  limit: number = 10;
}
