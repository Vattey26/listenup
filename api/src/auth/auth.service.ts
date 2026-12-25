import {
  ConflictException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import bcrypt from 'bcryptjs';
import {
  isPrismaErrorCode,
  SAFE_USER_SELECT,
  type SafeUser,
} from '../common/types.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { JwtService } from './jwt.service.js';

// Cost factor 10 matches api/prisma/seed.ts and balances security with responsiveness.
const BCRYPT_ROUNDS = 10;

// Precomputed valid bcrypt hash used to equalize timing when a username does not exist.
const DUMMY_PASSWORD_HASH = bcrypt.hashSync('listenup-timing-dummy-value', 10);

export interface AuthResponse {
  accessToken: string;
  user: SafeUser;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResponse> {
    const existing = await this.prisma.user.findUnique({
      where: { username: dto.username },
      select: { id: true },
    });
    if (existing) {
      throw new ConflictException('That username is already taken');
    }

    const passwordHash = await bcrypt.hash(dto.password, BCRYPT_ROUNDS);

    try {
      const user = await this.prisma.user.create({
        data: {
          username: dto.username,
          passwordHash,
          role: 'MEMBER',
          approved: true,
          active: true,
        },
        select: SAFE_USER_SELECT,
      });

      const accessToken = this.jwt.sign(user);
      return { accessToken, user };
    } catch (error) {
      if (isPrismaErrorCode(error, 'P2002')) {
        throw new ConflictException('That username is already taken');
      }
      throw error;
    }
  }

  async login(dto: LoginDto): Promise<AuthResponse> {
    const found = await this.prisma.user.findUnique({
      where: { username: dto.username },
      select: {
        ...SAFE_USER_SELECT,
        passwordHash: true,
      },
    });

    const hashToCompare = found?.passwordHash ?? DUMMY_PASSWORD_HASH;
    const valid = await bcrypt.compare(dto.password, hashToCompare);

    if (!found || !valid) {
      throw new UnauthorizedException('Invalid username or password');
    }
    if (!found.active) {
      throw new UnauthorizedException('This account has been deactivated');
    }

    const user: SafeUser = {
      id: found.id,
      username: found.username,
      role: found.role,
      approved: found.approved,
      active: found.active,
      createdAt: found.createdAt,
    };
    const accessToken = this.jwt.sign(user);
    return { accessToken, user };
  }
}
