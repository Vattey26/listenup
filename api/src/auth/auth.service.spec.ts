import { ConflictException, UnauthorizedException } from '@nestjs/common';
import bcrypt from 'bcryptjs';
import { AuthService } from './auth.service.js';
import type { PrismaService } from '../prisma/prisma.service.js';
import { JwtService } from './jwt.service.js';

describe('AuthService', () => {
  const createdAt = new Date('2026-01-01T00:00:00Z');
  let prisma: {
    user: {
      findUnique: ReturnType<typeof vi.fn>;
      create: ReturnType<typeof vi.fn>;
    };
  };
  let jwt: JwtService;
  let service: AuthService;

  beforeEach(() => {
    process.env.JWT_SECRET = 'test-secret-key-that-is-at-least-32-chars-long';
    prisma = {
      user: {
        findUnique: vi.fn(),
        create: vi.fn(),
      },
    };
    jwt = new JwtService();
    service = new AuthService(prisma as unknown as PrismaService, jwt);
  });

  it('hashes the password with bcrypt, forces MEMBER role, and omits passwordHash', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    prisma.user.create.mockImplementation(
      ({ data }: { data: { username: string; passwordHash: string; role: string; approved: boolean; active: boolean } }) =>
        Promise.resolve({
          id: 42,
          username: data.username,
          role: data.role,
          approved: data.approved,
          active: data.active,
          createdAt,
        }),
    );

    const result = await service.register({
      username: 'teen_01',
      password: 'MyStrongPassword1!',
    });

    const createArg = prisma.user.create.mock.calls[0][0] as {
      data: { passwordHash: string; role: string; approved: boolean; active: boolean };
    };
    expect(createArg.data.passwordHash).not.toBe('MyStrongPassword1!');
    expect(createArg.data.passwordHash.startsWith('$2')).toBe(true);
    expect(await bcrypt.compare('MyStrongPassword1!', createArg.data.passwordHash)).toBe(true);
    expect(createArg.data.role).toBe('MEMBER');
    expect(createArg.data.approved).toBe(true);
    expect(createArg.data.active).toBe(true);

    expect(result.user).not.toHaveProperty('passwordHash');
    expect(jwt.verify(result.accessToken).sub).toBe(42);
  });

  it('rejects duplicate username registration with 409 Conflict', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 1 });

    await expect(
      service.register({ username: 'member_01', password: 'MyStrongPassword1!' }),
    ).rejects.toThrow(ConflictException);
  });

  it('logs in with valid credentials and returns signed token without passwordHash', async () => {
    const hash = await bcrypt.hash('Passw0rd!', 10);
    prisma.user.findUnique.mockResolvedValue({
      id: 2,
      username: 'member_01',
      passwordHash: hash,
      role: 'MEMBER',
      approved: true,
      active: true,
      createdAt,
    });

    const result = await service.login({ username: 'member_01', password: 'Passw0rd!' });
    expect(result.user.username).toBe('member_01');
    expect(result.user).not.toHaveProperty('passwordHash');
    expect(jwt.verify(result.accessToken).role).toBe('MEMBER');
  });

  it('rejects wrong password with 401 Unauthorized', async () => {
    const hash = await bcrypt.hash('Passw0rd!', 10);
    prisma.user.findUnique.mockResolvedValue({
      id: 2,
      username: 'member_01',
      passwordHash: hash,
      role: 'MEMBER',
      approved: true,
      active: true,
      createdAt,
    });

    await expect(
      service.login({ username: 'member_01', password: 'WrongPassword!' }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('rejects unknown username with generic 401 Unauthorized', async () => {
    prisma.user.findUnique.mockResolvedValue(null);

    await expect(
      service.login({ username: 'nobody', password: 'SomePassword!' }),
    ).rejects.toThrow('Invalid username or password');
  });

  it('rejects deactivated accounts with 401 Unauthorized', async () => {
    const hash = await bcrypt.hash('Passw0rd!', 10);
    prisma.user.findUnique.mockResolvedValue({
      id: 3,
      username: 'member_02',
      passwordHash: hash,
      role: 'MEMBER',
      approved: true,
      active: false,
      createdAt,
    });

    await expect(
      service.login({ username: 'member_02', password: 'Passw0rd!' }),
    ).rejects.toThrow('This account has been deactivated');
  });
});
