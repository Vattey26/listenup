import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Length,
  Min,
} from 'class-validator';
import { DELIVERIES, PROVIDER_TYPES } from '../entities/provider.entity.js';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreateProviderDto {
  @Transform(trim)
  @IsString()
  @Length(2, 100)
  name!: string;

  @IsIn(PROVIDER_TYPES)
  type!: (typeof PROVIDER_TYPES)[number];

  @Transform(trim)
  @IsString()
  @Length(2, 50)
  province!: string;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(5)
  @IsString({ each: true })
  @Length(2, 30, { each: true })
  languages!: string[];

  @Transform(trim)
  @IsString()
  @Length(3, 200)
  contact!: string;

  @IsInt()
  @Min(0)
  priceFrom!: number;

  @IsInt()
  @Min(0)
  priceTo!: number;

  @IsIn(DELIVERIES)
  delivery!: (typeof DELIVERIES)[number];

  @IsOptional()
  @IsBoolean()
  verified?: boolean;
}
