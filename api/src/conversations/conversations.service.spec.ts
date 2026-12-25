import { ConflictException, ForbiddenException } from '@nestjs/common';
import type { SafeUser } from '../common/types.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { ConversationsService } from './conversations.service.js';

const member1: SafeUser = {
  id: 1,
  username: 'member_01',
  role: 'MEMBER',
  approved: true,
  active: true,
  createdAt: new Date(),
};

const member2: SafeUser = {
  id: 2,
  username: 'member_02',
  role: 'MEMBER',
  approved: true,
  active: true,
  createdAt: new Date(),
};

const volunteer1: SafeUser = {
  id: 3,
  username: 'volunteer_01',
  role: 'VOLUNTEER',
  approved: true,
  active: true,
  createdAt: new Date(),
};

const unapprovedVolunteer: SafeUser = {
  id: 4,
  username: 'volunteer_02',
  role: 'VOLUNTEER',
  approved: false,
  active: true,
  createdAt: new Date(),
};

describe('ConversationsService', () => {
  let prisma: {
    conversation: {
      findFirst: ReturnType<typeof vi.fn>;
      findUnique: ReturnType<typeof vi.fn>;
      findMany: ReturnType<typeof vi.fn>;
      create: ReturnType<typeof vi.fn>;
      updateMany: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
    };
    message: {
      findMany: ReturnType<typeof vi.fn>;
      create: ReturnType<typeof vi.fn>;
    };
  };
  let service: ConversationsService;

  beforeEach(() => {
    prisma = {
      conversation: {
        findFirst: vi.fn(),
        findUnique: vi.fn(),
        findMany: vi.fn(),
        create: vi.fn(),
        updateMany: vi.fn(),
        update: vi.fn(),
      },
      message: {
        findMany: vi.fn(),
        create: vi.fn(),
      },
    };
    service = new ConversationsService(prisma as unknown as PrismaService);
  });

  it('prevents a non-participant member from reading another member conversation', async () => {
    prisma.conversation.findUnique.mockResolvedValue({
      id: 10,
      status: 'ACTIVE',
      memberId: member1.id,
      volunteerId: volunteer1.id,
    });

    await expect(service.findOne(10, member2)).rejects.toThrow(
      ForbiddenException,
    );
    await expect(service.getMessages(10, member2, {})).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('blocks unapproved volunteers from listing or accepting conversations', async () => {
    expect(() =>
      service.findAll(unapprovedVolunteer, { status: 'WAITING' }),
    ).toThrow(ForbiddenException);
    await expect(service.accept(10, unapprovedVolunteer)).rejects.toThrow(
      ForbiddenException,
    );
  });

  it('rejects concurrent accept when conversation is no longer WAITING', async () => {
    prisma.conversation.findUnique.mockResolvedValue({
      id: 10,
      status: 'WAITING',
    });
    prisma.conversation.updateMany.mockResolvedValue({ count: 0 });

    await expect(service.accept(10, volunteer1)).rejects.toThrow(
      ConflictException,
    );
  });

  it('rejects sending a message to a non-ACTIVE conversation', async () => {
    prisma.conversation.findUnique.mockResolvedValue({
      id: 10,
      status: 'CLOSED',
      memberId: member1.id,
      volunteerId: volunteer1.id,
    });

    await expect(
      service.sendMessage(10, member1, { body: 'Hello' }),
    ).rejects.toThrow(ConflictException);
  });

  it('prevents a member from creating a second open conversation', async () => {
    prisma.conversation.findFirst.mockResolvedValue({
      id: 10,
      status: 'WAITING',
    });

    await expect(service.create(member1)).rejects.toThrow(ConflictException);
  });

  it('lets a participant report a conversation and lists report metadata without messages', async () => {
    prisma.conversation.findUnique
      .mockResolvedValueOnce({
        id: 10,
        status: 'ACTIVE',
        memberId: member1.id,
        volunteerId: volunteer1.id,
        reportedAt: null,
      })
      .mockResolvedValueOnce({
        id: 10,
        status: 'ACTIVE',
        reportedAt: new Date(),
        reportReason: 'Inappropriate messages',
      });
    prisma.conversation.updateMany.mockResolvedValue({ count: 1 });

    await service.report(10, member1, { reason: 'Inappropriate messages' });
    expect(prisma.conversation.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 10, reportedAt: null },
        data: expect.objectContaining({
          reportReason: 'Inappropriate messages',
        }),
      }),
    );
    expect(prisma.conversation.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 10 },
        select: expect.not.objectContaining({ messages: expect.anything() }),
      }),
    );

    await service.findReports();
    expect(prisma.conversation.findMany).toHaveBeenCalledWith({
      where: { reportedAt: { not: null } },
      select: expect.not.objectContaining({ messages: expect.anything() }),
      orderBy: { reportedAt: 'desc' },
    });
  });

  it('prevents a non-participant from reporting a conversation', async () => {
    prisma.conversation.findUnique.mockResolvedValue({
      id: 10,
      status: 'ACTIVE',
      memberId: member1.id,
      volunteerId: volunteer1.id,
      reportedAt: null,
    });

    await expect(
      service.report(10, member2, { reason: 'Inappropriate messages' }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('rejects a second report if another participant already reported', async () => {
    prisma.conversation.findUnique.mockResolvedValue({
      id: 10,
      status: 'ACTIVE',
      memberId: member1.id,
      volunteerId: volunteer1.id,
      reportedAt: null,
    });
    prisma.conversation.updateMany.mockResolvedValue({ count: 0 });

    await expect(
      service.report(10, member1, { reason: 'Inappropriate messages' }),
    ).rejects.toThrow(ConflictException);
  });

  it('sets senderId from authenticated participant when sending a message', async () => {
    prisma.conversation.findUnique.mockResolvedValue({
      id: 10,
      status: 'ACTIVE',
      memberId: member1.id,
      volunteerId: volunteer1.id,
    });
    prisma.message.create.mockResolvedValue({
      id: 1,
      conversationId: 10,
      senderId: volunteer1.id,
      body: 'I am here to listen.',
    });

    await service.sendMessage(10, volunteer1, { body: 'I am here to listen.' });
    expect(prisma.message.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          conversationId: 10,
          senderId: volunteer1.id,
          body: 'I am here to listen.',
        },
      }),
    );
  });
});
