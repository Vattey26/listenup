import { Transform } from 'class-transformer';
import { IsString, Length } from 'class-validator';

const normalizeUsername = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim().toLowerCase() : value;

export class LoginDto {
  @Transform(normalizeUsername)
  @IsString()
  @Length(1, 50, { message: 'Enter your username' })
  username!: string;

  @IsString()
  @Length(1, 72, { message: 'Enter your password' })
  password!: string;
}
