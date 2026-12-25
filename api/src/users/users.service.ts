import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { SAFE_USER_SELECT, type SafeUser } from '../common/types.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { QueryUsersDto } from './dto/query-users.dto.js';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  findAll(query: QueryUsersDto): Promise<SafeUser[]> {
    return this.prisma.user.findMany({
      where: {
        ...(query.role ? { role: query.role } : {}),
        ...(query.approved !== undefined ? { approved: query.approved } : {}),
        ...(query.active !== undefined ? { active: query.active } : {}),
      },
      select: SAFE_USER_SELECT,
      orderBy: { id: 'asc' },
    });
  }

  async approveVolunteer(id: number): Promise<SafeUser> {
    const existing = await this.prisma.user.findUnique({
      where: { id },
      select: SAFE_USER_SELECT,
    });
    if (!existing) {
      throw new NotFoundException(`User ${id} not found`);
    }
    if (existing.role !== 'VOLUNTEER') {
      throw new BadRequestException('Only volunteer accounts can be approved');
    }
    return this.prisma.user.update({
      where: { id },
      data: { approved: true },
      select: SAFE_USER_SELECT,
    });
  }

  async updateStatus(
    id: number,
    active: boolean,
    actorId: number,
  ): Promise<SafeUser> {
    if (id === actorId && !active) {
      throw new BadRequestException('You cannot deactivate your own account');
    }
    const existing = await this.prisma.user.findUnique({
      where: { id },
      select: { id: true },
    });
    if (!existing) {
      throw new NotFoundException(`User ${id} not found`);
    }
    return this.prisma.user.update({
      where: { id },
      data: { active },
      select: SAFE_USER_SELECT,
    });
  }
}
