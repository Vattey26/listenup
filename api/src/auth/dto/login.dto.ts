import { Transform } from 'class-transformer';
import { IsString, Length } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

const normalizeUsername = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

export class LoginDto {
  @ApiProperty({ example: 'dara_01' })
  @Transform(normalizeUsername)
  @ApiProperty({ writeOnly: true })
  @IsString()
  @Length(1, 50, { message: 'Enter your username' })
  username!: string;

  @IsString()
  @Length(1, 72, { message: 'Enter your password' })
  password!: string;
}
