import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { SafeUser } from '../common/types.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateMessageDto } from './dto/create-message.dto.js';
import { QueryConversationsDto } from './dto/query-conversations.dto.js';
import { QueryMessagesDto } from './dto/query-messages.dto.js';
import { ReportConversationDto } from './dto/report-conversation.dto.js';

const CONVERSATION_INCLUDE = {
  member: { select: { id: true, username: true } },
  volunteer: { select: { id: true, username: true } },
} as const;

const MESSAGE_INCLUDE = {
  sender: { select: { id: true, username: true, role: true } },
} as const;

@Injectable()
export class ConversationsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(member: SafeUser) {
    const existing = await this.prisma.conversation.findFirst({
      where: {
        memberId: member.id,
        status: { in: ['WAITING', 'ACTIVE'] },
      },
      select: { id: true, status: true },
    });
    if (existing) {
      throw new ConflictException(
        `You already have an open conversation (${existing.status.toLowerCase()})`,
      );
    }

    return this.prisma.conversation.create({
      data: {
        memberId: member.id,
        status: 'WAITING',
        volunteerId: null,
      },
      include: CONVERSATION_INCLUDE,
    });
  }

  findAll(user: SafeUser, query: QueryConversationsDto) {
    this.ensureApprovedIfVolunteer(user);

    if (user.role === 'MEMBER') {
      return this.prisma.conversation.findMany({
        where: {
          memberId: user.id,
          ...(query.status ? { status: query.status } : {}),
        },
        include: CONVERSATION_INCLUDE,
        orderBy: { createdAt: 'desc' },
      });
    }

    if (query.status === 'WAITING') {
      return this.prisma.conversation.findMany({
        where: { status: 'WAITING' },
        include: CONVERSATION_INCLUDE,
        orderBy: { createdAt: 'asc' },
      });
    }

    if (query.status) {
      return this.prisma.conversation.findMany({
        where: { volunteerId: user.id, status: query.status },
        include: CONVERSATION_INCLUDE,
        orderBy: { createdAt: 'desc' },
      });
    }

    return this.prisma.conversation.findMany({
      where: {
        OR: [{ status: 'WAITING' }, { volunteerId: user.id }],
      },
      include: CONVERSATION_INCLUDE,
      orderBy: [{ status: 'asc' }, { createdAt: 'asc' }],
    });
  }

  findReports() {
    return this.prisma.conversation.findMany({
      where: { reportedAt: { not: null } },
      select: {
        id: true,
        status: true,
        reportedAt: true,
        reportReason: true,
        member: { select: { id: true, username: true } },
        volunteer: { select: { id: true, username: true } },
      },
      orderBy: { reportedAt: 'desc' },
    });
  }

  async findOne(id: number, user: SafeUser) {
    return this.loadAsParticipant(id, user);
  }

  async accept(id: number, volunteer: SafeUser) {
    this.ensureApprovedIfVolunteer(volunteer);

    const existing = await this.prisma.conversation.findUnique({
      where: { id },
      select: { id: true, status: true },
    });
    if (!existing) {
      throw new NotFoundException(`Conversation ${id} not found`);
    }

    // Atomic conditional update prevents two volunteers from accepting the same request.
    const result = await this.prisma.conversation.updateMany({
      where: {
        id,
        status: 'WAITING',
        volunteerId: null,
      },
      data: {
        status: 'ACTIVE',
        volunteerId: volunteer.id,
      },
    });
    if (result.count === 0) {
      throw new ConflictException('This conversation is no longer waiting');
    }

    return this.prisma.conversation.findUnique({
      where: { id },
      include: CONVERSATION_INCLUDE,
    });
  }

  async close(id: number, user: SafeUser) {
    const conversation = await this.loadAsParticipant(id, user);
    if (conversation.status === 'CLOSED') {
      throw new ConflictException('This conversation is already closed');
    }

    return this.prisma.conversation.update({
      where: { id },
      data: {
        status: 'CLOSED',
        closedAt: new Date(),
      },
      include: CONVERSATION_INCLUDE,
    });
  }

  async report(id: number, user: SafeUser, dto: ReportConversationDto) {
    const conversation = await this.loadAsParticipant(id, user);
    if (conversation.reportedAt) {
      throw new ConflictException(
        'This conversation has already been reported',
      );
    }

    const result = await this.prisma.conversation.updateMany({
      where: { id, reportedAt: null },
      data: {
        reportedAt: new Date(),
        reportReason: dto.reason,
      },
    });
    if (result.count === 0) {
      throw new ConflictException(
        'This conversation has already been reported',
      );
    }

    return this.prisma.conversation.findUnique({
      where: { id },
      select: {
        id: true,
        status: true,
        reportedAt: true,
        reportReason: true,
      },
    });
  }

  async getMessages(id: number, user: SafeUser, query: QueryMessagesDto) {
    await this.loadAsParticipant(id, user);

    return this.prisma.message.findMany({
      where: {
        conversationId: id,
        ...(query.afterId ? { id: { gt: query.afterId } } : {}),
      },
      include: MESSAGE_INCLUDE,
      orderBy: { id: 'asc' },
    });
  }

  async sendMessage(id: number, user: SafeUser, dto: CreateMessageDto) {
    const conversation = await this.loadAsParticipant(id, user);
    if (conversation.status !== 'ACTIVE') {
      throw new ConflictException(
        'Messages can only be sent in an active conversation',
      );
    }

    return this.prisma.message.create({
      data: {
        conversationId: id,
        senderId: user.id,
        body: dto.body,
      },
      include: MESSAGE_INCLUDE,
    });
  }

  private ensureApprovedIfVolunteer(user: SafeUser) {
    if (user.role === 'VOLUNTEER' && !user.approved) {
      throw new ForbiddenException(
        'Your volunteer account is waiting for admin approval',
      );
    }
  }

  private async loadAsParticipant(id: number, user: SafeUser) {
    this.ensureApprovedIfVolunteer(user);

    const conversation = await this.prisma.conversation.findUnique({
      where: { id },
      include: CONVERSATION_INCLUDE,
    });
    if (!conversation) {
      throw new NotFoundException(`Conversation ${id} not found`);
    }

    const isParticipant =
      conversation.memberId === user.id || conversation.volunteerId === user.id;
    if (!isParticipant) {
      throw new ForbiddenException(
        'You do not have permission to access this conversation',
      );
    }

    return conversation;
  }
}
