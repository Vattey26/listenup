import { IsIn, IsOptional } from 'class-validator';
import { ConversationStatus } from '../../generated/prisma/client.js';

const STATUSES = [
  ConversationStatus.WAITING,
  ConversationStatus.ACTIVE,
  ConversationStatus.CLOSED,
] as const;

export class QueryConversationsDto {
  @IsOptional()
  @IsIn(STATUSES)
  status?: ConversationStatus;
}
