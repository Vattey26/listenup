import { type INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import bcrypt from 'bcryptjs';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { JwtService } from './../src/auth/jwt.service.js';
import { HttpExceptionFilter } from './../src/common/http-exception.filter.js';
import { PrismaService } from './../src/prisma/prisma.service.js';

type UserRow = {
  id: number;
  username: string;
  passwordHash: string;
  role: 'MEMBER' | 'VOLUNTEER' | 'ADMIN';
  approved: boolean;
  active: boolean;
  createdAt: Date;
};

type ConvRow = {
  id: number;
  status: 'WAITING' | 'ACTIVE' | 'CLOSED';
  memberId: number;
  volunteerId: number | null;
  createdAt: Date;
  closedAt: Date | null;
  reportedAt: Date | null;
  reportReason: string | null;
};

type MsgRow = {
  id: number;
  conversationId: number;
  senderId: number;
  body: string;
  sentAt: Date;
};

describe('ListenUp API (e2e)', () => {
  let app: INestApplication<App>;
  let jwt: JwtService;
  let users: UserRow[];
  let conversations: ConvRow[];
  let messages: MsgRow[];
  let nextUserId = 10;
  let nextConvId = 10;
  let nextMsgId = 10;

  const projectSelect = (row: UserRow, select?: Record<string, boolean>) => {
    if (!select) return { ...row };
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(select)) {
      if (v) out[k] = row[k as keyof UserRow];
    }
    return out;
  };

  beforeEach(async () => {
    process.env.JWT_SECRET = 'e2e-test-secret-key-at-least-32-characters';
    const hash = await bcrypt.hash('Passw0rd!', 10);
    const now = new Date('2026-01-01T00:00:00Z');

    users = [
      {
        id: 1,
        username: 'admin_01',
        passwordHash: hash,
        role: 'ADMIN',
        approved: true,
        active: true,
        createdAt: now,
      },
      {
        id: 2,
        username: 'member_01',
        passwordHash: hash,
        role: 'MEMBER',
        approved: true,
        active: true,
        createdAt: now,
      },
      {
        id: 3,
        username: 'member_02',
        passwordHash: hash,
        role: 'MEMBER',
        approved: true,
        active: true,
        createdAt: now,
      },
      {
        id: 4,
        username: 'volunteer_01',
        passwordHash: hash,
        role: 'VOLUNTEER',
        approved: true,
        active: true,
        createdAt: now,
      },
      {
        id: 5,
        username: 'volunteer_02',
        passwordHash: hash,
        role: 'VOLUNTEER',
        approved: false,
        active: true,
        createdAt: now,
      },
    ];
    conversations = [
      {
        id: 1,
        status: 'ACTIVE',
        memberId: 2,
        volunteerId: 4,
        createdAt: now,
        closedAt: null,
        reportedAt: null,
        reportReason: null,
      },
      {
        id: 2,
        status: 'WAITING',
        memberId: 3,
        volunteerId: null,
        createdAt: now,
        closedAt: null,
        reportedAt: null,
        reportReason: null,
      },
    ];
    messages = [
      {
        id: 1,
        conversationId: 1,
        senderId: 4,
        body: 'Hello, I am here to listen.',
        sentAt: now,
      },
    ];

    const providers = [
      {
        id: 1,
        name: 'Sample Clinic',
        type: 'CLINIC',
        province: 'Phnom Penh',
        languages: ['Khmer', 'English'],
        contact: 'Sample contact',
        priceFrom: 0,
        priceTo: 0,
        delivery: 'BOTH',
        verified: true,
      },
      {
        id: 2,
        name: 'Unverified Clinic',
        type: 'CLINIC',
        province: 'Kampot',
        languages: ['Khmer'],
        contact: 'Sample contact',
        priceFrom: 10,
        priceTo: 20,
        delivery: 'IN_PERSON',
        verified: false,
      },
    ];

    const helplines = [
      {
        id: 1,
        name: 'Sample Helpline A',
        phone: '000 000 000',
        hours: '24/7',
        languages: ['Khmer'],
        priority: 1,
        active: true,
        lastVerified: now,
      },
      {
        id: 2,
        name: 'Hidden Helpline',
        phone: '000 000 999',
        hours: '9-5',
        languages: ['English'],
        priority: 2,
        active: false,
        lastVerified: now,
      },
    ];

    const prismaMock = {
      $connect: vi.fn(),
      $disconnect: vi.fn(),
      user: {
        findUnique: vi.fn(
          ({
            where,
            select,
          }: {
            where: { id?: number; username?: string };
            select?: Record<string, boolean>;
          }) => {
            const found =
              where.id !== undefined
                ? users.find((u) => u.id === where.id)
                : users.find((u) => u.username === where.username);
            return found ? projectSelect(found, select) : null;
          },
        ),
        findMany: vi.fn(({ select }: { select?: Record<string, boolean> }) =>
          users.map((u) => projectSelect(u, select)),
        ),
        create: vi.fn(
          ({
            data,
            select,
          }: {
            data: Omit<UserRow, 'id' | 'createdAt'>;
            select?: Record<string, boolean>;
          }) => {
            const row: UserRow = {
              id: nextUserId++,
              createdAt: new Date(),
              ...data,
            };
            users.push(row);
            return projectSelect(row, select);
          },
        ),
        update: vi.fn(
          ({
            where,
            data,
            select,
          }: {
            where: { id: number };
            data: Partial<UserRow>;
            select?: Record<string, boolean>;
          }) => {
            const row = users.find((u) => u.id === where.id)!;
            Object.assign(row, data);
            return projectSelect(row, select);
          },
        ),
      },
      provider: {
        findMany: vi.fn(({ where }: { where?: { verified?: boolean } }) =>
          where?.verified ? providers.filter((p) => p.verified) : providers,
        ),
        count: vi.fn(
          ({ where }: { where?: { verified?: boolean } }) =>
            (where?.verified ? providers.filter((p) => p.verified) : providers)
              .length,
        ),
        findFirst: vi.fn(
          ({ where }: { where: { id: number; verified?: boolean } }) =>
            providers.find(
              (p) => p.id === where.id && (!where.verified || p.verified),
            ) ?? null,
        ),
        findUnique: vi.fn(
          ({ where }: { where: { id: number } }) =>
            providers.find((p) => p.id === where.id) ?? null,
        ),
        create: vi.fn(
          ({ data }: { data: Omit<(typeof providers)[number], 'id'> }) => {
            const row = { id: providers.length + 1, ...data };
            providers.push(row);
            return row;
          },
        ),
        update: vi.fn(
          ({
            where,
            data,
          }: {
            where: { id: number };
            data: Partial<(typeof providers)[number]>;
          }) => {
            const row = providers.find((p) => p.id === where.id)!;
            Object.assign(row, data);
            return row;
          },
        ),
        delete: vi.fn(({ where }: { where: { id: number } }) => {
          const idx = providers.findIndex((p) => p.id === where.id);
          if (idx === -1) throw { code: 'P2025' };
          providers.splice(idx, 1);
        }),
      },
      helpline: {
        findMany: vi.fn(({ where }: { where?: { active?: boolean } }) =>
          where?.active ? helplines.filter((h) => h.active) : helplines,
        ),
        findFirst: vi.fn(
          ({ where }: { where: { id: number; active?: boolean } }) =>
            helplines.find(
              (h) => h.id === where.id && (!where.active || h.active),
            ) ?? null,
        ),
        findUnique: vi.fn(
          ({ where }: { where: { id: number } }) =>
            helplines.find((h) => h.id === where.id) ?? null,
        ),
        create: vi.fn(
          ({ data }: { data: Omit<(typeof helplines)[number], 'id'> }) => {
            const row = { id: helplines.length + 1, ...data };
            helplines.push(row);
            return row;
          },
        ),
      },
      conversation: {
        findFirst: vi.fn(
          ({
            where,
          }: {
            where: { memberId: number; status: { in: string[] } };
          }) =>
            conversations.find(
              (c) =>
                c.memberId === where.memberId &&
                where.status.in.includes(c.status),
            ) ?? null,
        ),
        findUnique: vi.fn(({ where }: { where: { id: number } }) => {
          const c = conversations.find((row) => row.id === where.id);
          if (!c) return null;
          return {
            ...c,
            member: users.find((u) => u.id === c.memberId)
              ? {
                  id: c.memberId,
                  username: users.find((u) => u.id === c.memberId)!.username,
                }
              : undefined,
            volunteer: c.volunteerId
              ? {
                  id: c.volunteerId,
                  username: users.find((u) => u.id === c.volunteerId)!.username,
                }
              : null,
          };
        }),
        findMany: vi.fn(({ where }: { where?: Record<string, unknown> }) =>
          conversations
            .filter((c) => {
              if (!where) return true;
              if (typeof where.status === 'string' && c.status !== where.status)
                return false;
              if (
                typeof where.memberId === 'number' &&
                c.memberId !== where.memberId
              )
                return false;
              if (where.reportedAt && c.reportedAt === null) return false;
              return true;
            })
            .map((c) => ({
              ...c,
              member: {
                id: c.memberId,
                username: users.find((u) => u.id === c.memberId)!.username,
              },
              volunteer: c.volunteerId
                ? {
                    id: c.volunteerId,
                    username: users.find((u) => u.id === c.volunteerId)!
                      .username,
                  }
                : null,
            })),
        ),
        create: vi.fn(
          ({
            data,
          }: {
            data: { memberId: number; status: 'WAITING'; volunteerId: null };
          }) => {
            const row: ConvRow = {
              id: nextConvId++,
              createdAt: new Date(),
              closedAt: null,
              reportedAt: null,
              reportReason: null,
              ...data,
            };
            conversations.push(row);
            return row;
          },
        ),
        updateMany: vi.fn(
          ({
            where,
            data,
          }: {
            where: Partial<ConvRow>;
            data: Partial<ConvRow>;
          }) => {
            const row = conversations.find((c) =>
              Object.entries(where).every(
                ([key, value]) => c[key as keyof ConvRow] === value,
              ),
            );
            if (!row) return { count: 0 };
            Object.assign(row, data);
            return { count: 1 };
          },
        ),
        update: vi.fn(
          ({
            where,
            data,
          }: {
            where: { id: number };
            data: Partial<ConvRow>;
          }) => {
            const row = conversations.find((c) => c.id === where.id)!;
            Object.assign(row, data);
            return row;
          },
        ),
      },
      message: {
        findMany: vi.fn(
          ({
            where,
          }: {
            where: { conversationId: number; id?: { gt: number } };
          }) =>
            messages.filter(
              (m) =>
                m.conversationId === where.conversationId &&
                (!where.id || m.id > where.id.gt),
            ),
        ),
        create: vi.fn(
          ({
            data,
          }: {
            data: { conversationId: number; senderId: number; body: string };
          }) => {
            const row: MsgRow = {
              id: nextMsgId++,
              sentAt: new Date(),
              ...data,
            };
            messages.push(row);
            return row;
          },
        ),
      },
    };

    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider(PrismaService)
      .useValue(prismaMock)
      .compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.useGlobalFilters(new HttpExceptionFilter());
    await app.init();
    jwt = app.get(JwtService);
  });

  afterEach(async () => {
    await app.close();
  });

  const authHeader = (id: number, username: string, role: UserRow['role']) => ({
    Authorization: `Bearer ${jwt.sign({ id, username, role })}`,
  });

  it('allows public access to /health, verified /providers, /providers/filters, and active /helplines', async () => {
    await request(app.getHttpServer())
      .get('/health')
      .expect(200)
      .expect({ status: 'ok' });

    const providersRes = await request(app.getHttpServer())
      .get('/providers?page=1&limit=10')
      .expect(200);
    expect(providersRes.body.data).toHaveLength(1);
    expect(providersRes.body.data[0].verified).toBe(true);

    await request(app.getHttpServer()).get('/providers/2').expect(404);

    const filtersRes = await request(app.getHttpServer())
      .get('/providers/filters')
      .expect(200);
    expect(filtersRes.body.provinces).toEqual(['Phnom Penh']);

    const helplinesRes = await request(app.getHttpServer())
      .get('/helplines')
      .expect(200);
    expect(helplinesRes.body).toHaveLength(1);
  });

  it('registers, rejects invalid/duplicate input, logs in, and omits passwordHash', async () => {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ username: 'a', password: 'short' })
      .expect(400);

    const reg = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ username: 'New_Teen', password: 'StrongPassword1!' })
      .expect(201);

    expect(reg.body.user.username).toBe('new_teen');
    expect(reg.body.user.role).toBe('MEMBER');
    expect(reg.body.user).not.toHaveProperty('passwordHash');

    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ username: 'new_teen', password: 'StrongPassword1!' })
      .expect(409);

    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ username: 'new_teen', password: 'WrongPassword!' })
      .expect(401);

    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ username: 'new_teen', password: 'StrongPassword1!' })
      .expect(200);

    await request(app.getHttpServer())
      .get('/auth/me')
      .set('Authorization', `Bearer ${login.body.accessToken}`)
      .expect(200);
  });

  it('creates one waiting request and lets the member cancel it', async () => {
    const registration = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ username: 'chat_member', password: 'StrongPassword1!' })
      .expect(201);
    const headers = {
      Authorization: `Bearer ${registration.body.accessToken}`,
    };

    const created = await request(app.getHttpServer())
      .post('/conversations')
      .set(headers)
      .expect(201);
    expect(created.body.status).toBe('WAITING');

    await request(app.getHttpServer())
      .post('/conversations')
      .set(headers)
      .expect(409);

    await request(app.getHttpServer())
      .patch(`/conversations/${created.body.id}/close`)
      .set(headers)
      .expect(200)
      .expect(({ body }) => expect(body.status).toBe('CLOSED'));

    await request(app.getHttpServer())
      .post('/conversations')
      .set(headers)
      .expect(201);
  });

  it('enforces RBAC, volunteer approval, and conversation privacy/ownership', async () => {
    // Unauthenticated
    await request(app.getHttpServer()).get('/auth/me').expect(401);
    await request(app.getHttpServer()).get('/users').expect(401);
    await request(app.getHttpServer()).get('/conversations').expect(401);

    // Admin cannot read conversations (privacy by design)
    await request(app.getHttpServer())
      .get('/conversations')
      .set(authHeader(1, 'admin_01', 'ADMIN'))
      .expect(403);
    await request(app.getHttpServer())
      .get('/conversations/1/messages')
      .set(authHeader(1, 'admin_01', 'ADMIN'))
      .expect(403);
    await request(app.getHttpServer())
      .get('/conversations/1')
      .set(authHeader(1, 'admin_01', 'ADMIN'))
      .expect(403);
    await request(app.getHttpServer())
      .get('/conversations/reports')
      .set(authHeader(2, 'member_01', 'MEMBER'))
      .expect(403);

    // Admin can manage unverified providers and inactive helplines
    const manageProviders = await request(app.getHttpServer())
      .get('/providers/manage')
      .set(authHeader(1, 'admin_01', 'ADMIN'))
      .expect(200);
    expect(manageProviders.body).toHaveLength(2);

    const manageHelplines = await request(app.getHttpServer())
      .get('/helplines/manage')
      .set(authHeader(1, 'admin_01', 'ADMIN'))
      .expect(200);
    expect(manageHelplines.body).toHaveLength(2);

    // Member cannot access admin routes
    await request(app.getHttpServer())
      .get('/users')
      .set(authHeader(2, 'member_01', 'MEMBER'))
      .expect(403);
    await request(app.getHttpServer())
      .get('/providers/manage')
      .set(authHeader(2, 'member_01', 'MEMBER'))
      .expect(403);

    // Unapproved volunteer cannot view queue or accept
    await request(app.getHttpServer())
      .get('/conversations?status=WAITING')
      .set(authHeader(5, 'volunteer_02', 'VOLUNTEER'))
      .expect(403);
    await request(app.getHttpServer())
      .patch('/conversations/2/accept')
      .set(authHeader(5, 'volunteer_02', 'VOLUNTEER'))
      .expect(403);

    // Non-participant member cannot read another member's chat
    await request(app.getHttpServer())
      .get('/conversations/1/messages')
      .set(authHeader(3, 'member_02', 'MEMBER'))
      .expect(403);

    // Participant can send valid message; empty message gets 400
    await request(app.getHttpServer())
      .post('/conversations/1/messages')
      .set(authHeader(2, 'member_01', 'MEMBER'))
      .send({ body: '   ' })
      .expect(400);

    await request(app.getHttpServer())
      .post('/conversations/1/messages')
      .set(authHeader(2, 'member_01', 'MEMBER'))
      .send({ body: 'x'.repeat(1001) })
      .expect(400);

    await request(app.getHttpServer())
      .post('/conversations/1/messages')
      .set(authHeader(2, 'member_01', 'MEMBER'))
      .send({ body: 'Thank you for listening.' })
      .expect(201);

    // Approved volunteer accepts waiting request once; second accept gets 409
    await request(app.getHttpServer())
      .patch('/conversations/2/accept')
      .set(authHeader(4, 'volunteer_01', 'VOLUNTEER'))
      .expect(200);
    await request(app.getHttpServer())
      .patch('/conversations/2/accept')
      .set(authHeader(4, 'volunteer_01', 'VOLUNTEER'))
      .expect(409);

    // Close chat, then sending a new message fails with 409
    await request(app.getHttpServer())
      .patch('/conversations/1/close')
      .set(authHeader(2, 'member_01', 'MEMBER'))
      .expect(200);
    await request(app.getHttpServer())
      .post('/conversations/1/messages')
      .set(authHeader(2, 'member_01', 'MEMBER'))
      .send({ body: 'One more message' })
      .expect(409);

    // Admin approves volunteer_02, then deactivates member_02 (token immediately blocked)
    await request(app.getHttpServer())
      .patch('/users/5/approve')
      .set(authHeader(1, 'admin_01', 'ADMIN'))
      .expect(200);
    await request(app.getHttpServer())
      .get('/conversations?status=WAITING')
      .set(authHeader(5, 'volunteer_02', 'VOLUNTEER'))
      .expect(200);

    await request(app.getHttpServer())
      .patch('/users/3/status')
      .set(authHeader(1, 'admin_01', 'ADMIN'))
      .send({ active: false })
      .expect(200);
    await request(app.getHttpServer())
      .get('/auth/me')
      .set(authHeader(3, 'member_02', 'MEMBER'))
      .expect(401);
    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ username: 'member_02', password: 'Passw0rd!' })
      .expect(401);
  });

  it('lets participants report chats while admins receive report metadata only', async () => {
    await request(app.getHttpServer())
      .post('/conversations/1/report')
      .set(authHeader(2, 'member_01', 'MEMBER'))
      .send({ reason: '   ' })
      .expect(400);

    await request(app.getHttpServer())
      .post('/conversations/1/report')
      .set(authHeader(2, 'member_01', 'MEMBER'))
      .send({ reason: 'x'.repeat(501) })
      .expect(400);

    await request(app.getHttpServer())
      .post('/conversations/1/report')
      .set(authHeader(3, 'member_02', 'MEMBER'))
      .send({ reason: 'Inappropriate messages' })
      .expect(403);

    await request(app.getHttpServer())
      .post('/conversations/1/report')
      .set(authHeader(2, 'member_01', 'MEMBER'))
      .send({ reason: 'Inappropriate messages' })
      .expect(200);

    const reports = await request(app.getHttpServer())
      .get('/conversations/reports')
      .set(authHeader(1, 'admin_01', 'ADMIN'))
      .expect(200);
    expect(reports.body).toHaveLength(1);
    expect(reports.body[0].reportReason).toBe('Inappropriate messages');
    expect(reports.body[0]).not.toHaveProperty('messages');

    await request(app.getHttpServer())
      .get('/conversations/1/messages')
      .set(authHeader(1, 'admin_01', 'ADMIN'))
      .expect(403);

    await request(app.getHttpServer())
      .post('/conversations/1/report')
      .set(authHeader(2, 'member_01', 'MEMBER'))
      .send({ reason: 'Another reason' })
      .expect(409);
  });
});
