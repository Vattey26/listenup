import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { PrismaService } from '../prisma/prisma.service.js';
import { UsersService } from './users.service.js';

describe('UsersService', () => {
  let prisma: {
    user: {
      findMany: ReturnType<typeof vi.fn>;
      findUnique: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
    };
  };
  let service: UsersService;

  beforeEach(() => {
    prisma = {
      user: {
        findMany: vi.fn(),
        findUnique: vi.fn(),
        update: vi.fn(),
      },
    };
    service = new UsersService(prisma as unknown as PrismaService);
  });

  it('approves a pending volunteer account', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: 5,
      username: 'volunteer_02',
      role: 'VOLUNTEER',
      approved: false,
      active: true,
    });
    prisma.user.update.mockResolvedValue({
      id: 5,
      username: 'volunteer_02',
      role: 'VOLUNTEER',
      approved: true,
      active: true,
    });

    const updated = await service.approveVolunteer(5);
    expect(updated.approved).toBe(true);
    expect(prisma.user.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 5 }, data: { approved: true } }),
    );
  });

  it('rejects approving a non-volunteer account', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 2, role: 'MEMBER' });
    await expect(service.approveVolunteer(2)).rejects.toThrow(BadRequestException);
  });

  it('throws 404 when approving a missing user', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    await expect(service.approveVolunteer(999)).rejects.toThrow(NotFoundException);
  });

  it('prevents an admin from deactivating their own account', async () => {
    await expect(service.updateStatus(1, false, 1)).rejects.toThrow(BadRequestException);
  });

  it('deactivates another user account', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 2 });
    prisma.user.update.mockResolvedValue({ id: 2, active: false });

    const res = await service.updateStatus(2, false, 1);
    expect(res.active).toBe(false);
  });
});
