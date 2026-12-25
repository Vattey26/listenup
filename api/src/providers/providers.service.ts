import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '../generated/prisma/client.js';
import { isPrismaErrorCode } from '../common/types.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateProviderDto } from './dto/create-provider.dto.js';
import { QueryProvidersDto } from './dto/query-providers.dto.js';
import { UpdateProviderDto } from './dto/update-provider.dto.js';

@Injectable()
export class ProviderService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(q: QueryProvidersDto) {
    const where: Prisma.ProviderWhereInput = {
      verified: true,
      ...(q.type ? { type: q.type } : {}),
      ...(q.search
        ? { name: { contains: q.search.trim(), mode: 'insensitive' } }
        : {}),
      ...(q.province
        ? { province: { equals: q.province.trim(), mode: 'insensitive' } }
        : {}),
      ...(q.free ? { priceTo: 0 } : {}),
      ...(q.delivery
        ? { delivery: { in: [q.delivery, 'BOTH'] } }
        : {}),
    };

    const start = (q.page - 1) * q.limit;
    const language = q.language?.trim().toLowerCase();

    if (language) {
      const candidates = await this.prisma.provider.findMany({
        where,
        orderBy: { id: 'asc' },
      });
      const matches = candidates.filter((p) =>
        p.languages.some((l) => l.toLowerCase() === language),
      );
      return {
        data: matches.slice(start, start + q.limit),
        page: q.page,
        limit: q.limit,
        total: matches.length,
      };
    }

    const [data, total] = await Promise.all([
      this.prisma.provider.findMany({
        where,
        orderBy: { id: 'asc' },
        skip: start,
        take: q.limit,
      }),
      this.prisma.provider.count({ where }),
    ]);

    return {
      data,
      page: q.page,
      limit: q.limit,
      total,
    };
  }

  async getFilters() {
    const rows = await this.prisma.provider.findMany({
      where: { verified: true },
      select: { province: true, languages: true },
    });
    const provinces = [...new Set(rows.map((r) => r.province))].sort((a, b) =>
      a.localeCompare(b),
    );
    const languages = [
      ...new Set(rows.flatMap((r) => r.languages)),
    ].sort((a, b) => a.localeCompare(b));
    return { provinces, languages };
  }

  findAllForAdmin() {
    return this.prisma.provider.findMany({
      orderBy: { id: 'asc' },
    });
  }

  async findOne(id: number) {
    const found = await this.prisma.provider.findFirst({
      where: { id, verified: true },
    });
    if (!found) {
      throw new NotFoundException(`Provider ${id} not found`);
    }
    return found;
  }

  create(dto: CreateProviderDto) {
    this.checkPrices(dto.priceFrom, dto.priceTo);
    return this.prisma.provider.create({
      data: {
        name: dto.name,
        type: dto.type,
        province: dto.province,
        languages: dto.languages,
        contact: dto.contact,
        priceFrom: dto.priceFrom,
        priceTo: dto.priceTo,
        delivery: dto.delivery,
        verified: dto.verified ?? false,
      },
    });
  }

  async update(id: number, dto: UpdateProviderDto) {
    const existing = await this.prisma.provider.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Provider ${id} not found`);
    }
    this.checkPrices(
      dto.priceFrom ?? existing.priceFrom,
      dto.priceTo ?? existing.priceTo,
    );
    return this.prisma.provider.update({
      where: { id },
      data: dto,
    });
  }

  async remove(id: number) {
    try {
      await this.prisma.provider.delete({ where: { id } });
    } catch (error) {
      if (isPrismaErrorCode(error, 'P2025')) {
        throw new NotFoundException(`Provider ${id} not found`);
      }
      throw error;
    }
  }

  private checkPrices(from: number, to: number) {
    if (to < from) {
      throw new BadRequestException([
        'priceTo must be greater than or equal to priceFrom',
      ]);
    }
  }
}
