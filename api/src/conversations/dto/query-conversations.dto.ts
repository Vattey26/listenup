import { IsIn, IsOptional } from 'class-validator';
import { ConversationStatus } from '../../generated/prisma/client.js';
import { ApiPropertyOptional } from '@nestjs/swagger';

const STATUSES = [
  ConversationStatus.WAITING,
  ConversationStatus.ACTIVE,
  ConversationStatus.CLOSED,
] as const;

export class QueryConversationsDto {
  @ApiPropertyOptional({ enum: STATUSES })
  @IsOptional()
  @IsIn(STATUSES)
  status?: ConversationStatus;
}
