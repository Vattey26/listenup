import { Transform } from 'class-transformer';
import { IsString, Length, Matches } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

const normalizeUsername = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

export class RegisterDto {
  @ApiProperty({ minLength: 3, maxLength: 20, example: 'dara_01' })
  @Transform(normalizeUsername)
  @ApiProperty({ minLength: 8, maxLength: 72, writeOnly: true })
  @IsString()
  @Length(3, 20, { message: 'Username must be 3 to 20 characters' })
  @Matches(/^[a-z0-9_]+$/, {
    message: 'Username may contain only letters, numbers and underscores',
  })
  username!: string;

  @IsString()
  @Length(8, 72, { message: 'Password must be between 8 and 72 characters' })
  password!: string;
}
