import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { PrismaService } from '../prisma/prisma.service.js';
import { ProviderService } from './providers.service.js';

describe('ProviderService', () => {
  let prisma: {
    provider: {
      findMany: ReturnType<typeof vi.fn>;
      findFirst: ReturnType<typeof vi.fn>;
      findUnique: ReturnType<typeof vi.fn>;
      count: ReturnType<typeof vi.fn>;
      create: ReturnType<typeof vi.fn>;
      update: ReturnType<typeof vi.fn>;
      delete: ReturnType<typeof vi.fn>;
    };
  };
  let service: ProviderService;

  beforeEach(() => {
    prisma = {
      provider: {
        findMany: vi.fn(),
        findFirst: vi.fn(),
        findUnique: vi.fn(),
        count: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
      },
    };
    service = new ProviderService(prisma as unknown as PrismaService);
  });

  it('paginates and filters verified providers with combined filters', async () => {
    prisma.provider.findMany.mockResolvedValue([
      {
        id: 1,
        name: 'Sample Clinic',
        type: 'CLINIC',
        province: 'Phnom Penh',
        languages: ['Khmer', 'English'],
        contact: 'Sample',
        priceFrom: 0,
        priceTo: 0,
        delivery: 'BOTH',
        verified: true,
      },
    ]);
    prisma.provider.count.mockResolvedValue(12);

    const res = await service.findAll({
      province: 'Phnom Penh',
      free: true,
      delivery: 'ONLINE',
      type: 'CLINIC',
      page: 2,
      limit: 10,
    });

    expect(prisma.provider.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          verified: true,
          type: 'CLINIC',
          province: { equals: 'Phnom Penh', mode: 'insensitive' },
          priceTo: 0,
          delivery: { in: ['ONLINE', 'BOTH'] },
        },
        skip: 10,
        take: 10,
      }),
    );
    expect(res.total).toBe(12);
    expect(res.page).toBe(2);
    expect(res.limit).toBe(10);
  });

  it('filters language case-insensitively and paginates matches', async () => {
    prisma.provider.findMany.mockResolvedValue([
      { id: 1, name: 'A', languages: ['Khmer'] },
      { id: 2, name: 'B', languages: ['English', 'Khmer'] },
      { id: 3, name: 'C', languages: ['English'] },
    ]);

    const res = await service.findAll({ language: 'khmer', page: 2, limit: 1 });
    expect(res.total).toBe(2);
    expect(res.data).toEqual([{ id: 2, name: 'B', languages: ['English', 'Khmer'] }]);
  });

  it('returns sorted deduplicated filter options from verified providers', async () => {
    prisma.provider.findMany.mockResolvedValue([
      { province: 'Siem Reap', languages: ['Khmer'] },
      { province: 'Battambang', languages: ['English', 'Khmer'] },
      { province: 'Siem Reap', languages: ['French'] },
    ]);

    const filters = await service.getFilters();
    expect(filters).toEqual({
      provinces: ['Battambang', 'Siem Reap'],
      languages: ['English', 'French', 'Khmer'],
    });
  });

  it('throws 404 when a verified provider is not found', async () => {
    prisma.provider.findFirst.mockResolvedValue(null);
    await expect(service.findOne(999)).rejects.toThrow(NotFoundException);
  });

  it('rejects priceTo lower than priceFrom on create and update', async () => {
    expect(() =>
      service.create({
        name: 'Clinic A',
        type: 'CLINIC',
        province: 'Phnom Penh',
        languages: ['Khmer'],
        contact: '012 345 678',
        priceFrom: 30,
        priceTo: 10,
        delivery: 'ONLINE',
      }),
    ).toThrow(BadRequestException);

    prisma.provider.findUnique.mockResolvedValue({ id: 1, priceFrom: 20, priceTo: 40 });
    await expect(service.update(1, { priceTo: 10 })).rejects.toThrow(BadRequestException);
  });

  it('maps Prisma P2025 delete error to 404', async () => {
    prisma.provider.delete.mockRejectedValue({ code: 'P2025' });
    await expect(service.remove(404)).rejects.toThrow(NotFoundException);
  });
});
