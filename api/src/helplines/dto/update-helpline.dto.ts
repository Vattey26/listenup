import { PartialType } from '@nestjs/mapped-types';
import { CreateHelplineDto } from './create-helpline.dto.js';

export class UpdateHelplineDto extends PartialType(CreateHelplineDto) {}
