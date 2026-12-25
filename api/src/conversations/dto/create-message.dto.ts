import { Transform } from 'class-transformer';
import { IsString, Length } from 'class-validator';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreateMessageDto {
  @Transform(trim)
  @IsString()
  @Length(1, 1000, { message: 'Message must be 1 to 1000 characters' })
  body!: string;
}
