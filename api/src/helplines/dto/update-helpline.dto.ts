import { PartialType } from '@nestjs/swagger';
import { CreateHelplineDto } from './create-helpline.dto.js';

export class UpdateHelplineDto extends PartialType(CreateHelplineDto) {}
