import { NotFoundException } from '@nestjs/common';
import type { PrismaService } from '../prisma/prisma.service.js';
import { HelplinesService } from './helplines.service.js';

describe('HelplinesService', () => {
  let prisma: {
    helpline: {
      findMany: ReturnType<typeof vi.fn>;
      findFirst: ReturnType<typeof vi.fn>;
      findUnique: ReturnType<typeof vi.fn>;
      create: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
      delete: ReturnType<typeof vi.fn>;
    };
  };
  let service: HelplinesService;

  beforeEach(() => {
    prisma = {
      helpline: {
        findMany: vi.fn(),
        findFirst: vi.fn(),
        findUnique: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
    };
    service = new HelplinesService(prisma as unknown as PrismaService);
  });

  it('returns only active helplines ordered by priority', async () => {
    prisma.helpline.findMany.mockResolvedValue([{ id: 1, name: 'Line A', priority: 1 }]);
    const res = await service.findAll();

    expect(prisma.helpline.findMany).toHaveBeenCalledWith({
      where: { active: true },
      orderBy: [{ priority: 'asc' }, { id: 'asc' }],
    });
    expect(res).toHaveLength(1);
  });

  it('returns all helplines including inactive for admin management', async () => {
    prisma.helpline.findMany.mockResolvedValue([
      { id: 1, active: true },
      { id: 2, active: false },
    ]);
    const res = await service.findAllForAdmin();

    expect(prisma.helpline.findMany).toHaveBeenCalledWith({
      orderBy: [{ priority: 'asc' }, { id: 'asc' }],
    });
    expect(res).toHaveLength(2);
  });

  it('creates a helpline with parsed lastVerified date and defaults', async () => {
    prisma.helpline.create.mockImplementation(({ data }: { data: unknown }) =>
      Promise.resolve({ id: 5, ...(data as object) }),
    );
    const created = await service.create({
      name: 'Sample Helpline',
      phone: '000 000 000',
      hours: '24/7',
      languages: ['Khmer'],
      lastVerified: '2026-06-01',
    });

    expect(created).toMatchObject({
      priority: 1,
      active: true,
      lastVerified: new Date('2026-06-01'),
    });
  });

  it('throws 404 for missing helpline on findOne, update, and remove', async () => {
    prisma.helpline.findFirst.mockResolvedValue(null);
    prisma.helpline.findUnique.mockResolvedValue(null);
    prisma.helpline.delete.mockRejectedValue({ code: 'P2025' });

    await expect(service.findOne(99)).rejects.toThrow(NotFoundException);
    await expect(service.update(99, { hours: '9-5' })).rejects.toThrow(NotFoundException);
    await expect(service.remove(99)).rejects.toThrow(NotFoundException);
  });
});
