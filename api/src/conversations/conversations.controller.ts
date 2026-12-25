import {
  Body,
  Controller,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CurrentUser, RequireApproved, Roles } from '../auth/decorators.js';
import type { SafeUser } from '../common/types.js';
import { ConversationsService } from './conversations.service.js';
import { CreateMessageDto } from './dto/create-message.dto.js';
import { QueryConversationsDto } from './dto/query-conversations.dto.js';
import { QueryMessagesDto } from './dto/query-messages.dto.js';
import { ReportConversationDto } from './dto/report-conversation.dto.js';

// Privacy by design: admins cannot read or participate in conversations.
@Controller('conversations')
@Roles('MEMBER', 'VOLUNTEER')
@ApiTags('conversations')
@ApiBearerAuth()
export class ConversationsController {
  constructor(private readonly conversations: ConversationsService) {}

  @Post()
  @Roles('MEMBER')
  create(@CurrentUser() user: SafeUser) {
    return this.conversations.create(user);
  }

  @Get()
  findAll(
    @CurrentUser() user: SafeUser,
    @Query() query: QueryConversationsDto,
  ) {
    return this.conversations.findAll(user, query);
  }

  @Get('reports')
  @Roles('ADMIN')
  findReports() {
    return this.conversations.findReports();
  }

  @Get(':id')
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: SafeUser,
  ) {
    return this.conversations.findOne(id, user);
  }

  @Patch(':id/accept')
  @Roles('VOLUNTEER')
  @RequireApproved()
  accept(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: SafeUser) {
    return this.conversations.accept(id, user);
  }

  @Patch(':id/close')
  close(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: SafeUser) {
    return this.conversations.close(id, user);
  }

  @Post(':id/report')
  @HttpCode(200)
  report(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: SafeUser,
    @Body() dto: ReportConversationDto,
  ) {
    return this.conversations.report(id, user, dto);
  }

  @Get(':id/messages')
  getMessages(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: SafeUser,
    @Query() query: QueryMessagesDto,
  ) {
    return this.conversations.getMessages(id, user, query);
  }

  @Post(':id/messages')
  sendMessage(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: SafeUser,
    @Body() dto: CreateMessageDto,
  ) {
    return this.conversations.sendMessage(id, user, dto);
  }
}
