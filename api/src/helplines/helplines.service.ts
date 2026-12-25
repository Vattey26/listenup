import { Injectable, NotFoundException } from '@nestjs/common';
import { isPrismaErrorCode } from '../common/types.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateHelplineDto } from './dto/create-helpline.dto.js';
import { UpdateHelplineDto } from './dto/update-helpline.dto.js';

@Injectable()
export class HelplinesService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return this.prisma.helpline.findMany({
      where: { active: true },
      orderBy: [{ priority: 'asc' }, { id: 'asc' }],
    });
  }

  findAllForAdmin() {
    return this.prisma.helpline.findMany({
      orderBy: [{ priority: 'asc' }, { id: 'asc' }],
    });
  }

  async findOne(id: number) {
    const found = await this.prisma.helpline.findFirst({
      where: { id, active: true },
    });
    if (!found) {
      throw new NotFoundException(`Helpline ${id} not found`);
    }
    return found;
  }

  create(dto: CreateHelplineDto) {
    return this.prisma.helpline.create({
      data: {
        name: dto.name,
        phone: dto.phone,
        hours: dto.hours,
        languages: dto.languages,
        priority: dto.priority ?? 1,
        active: dto.active ?? true,
        lastVerified: new Date(dto.lastVerified),
      },
    });
  }

  async update(id: number, dto: UpdateHelplineDto) {
    const existing = await this.prisma.helpline.findUnique({ where: { id } });
    if (!existing) {
      throw new NotFoundException(`Helpline ${id} not found`);
    }
    return this.prisma.helpline.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name } : {}),
        ...(dto.phone !== undefined ? { phone: dto.phone } : {}),
        ...(dto.hours !== undefined ? { hours: dto.hours } : {}),
        ...(dto.languages !== undefined ? { languages: dto.languages } : {}),
        ...(dto.priority !== undefined ? { priority: dto.priority } : {}),
        ...(dto.active !== undefined ? { active: dto.active } : {}),
        ...(dto.lastVerified !== undefined
          ? { lastVerified: new Date(dto.lastVerified) }
          : {}),
      },
    });
  }

  async remove(id: number) {
    try {
      await this.prisma.helpline.delete({ where: { id } });
    } catch (error) {
      if (isPrismaErrorCode(error, 'P2025')) {
        throw new NotFoundException(`Helpline ${id} not found`);
      }
      throw error;
    }
  }
}
