import { createHmac, timingSafeEqual } from 'node:crypto';
import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import type { Role } from '../generated/prisma/client.js';

export interface JwtPayload {
  sub: number;
  username: string;
  role: Role;
  iat: number;
  exp: number;
}

const DEV_FALLBACK_SECRET = 'listenup-dev-only-jwt-secret-change-in-env';
const DEFAULT_TTL_SECONDS = 60 * 60 * 24; // 24 hours
const JWT_HEADER_B64 = Buffer.from(
  JSON.stringify({ alg: 'HS256', typ: 'JWT' }),
).toString('base64url');

/**
 * Standard RFC 7519 HS256 JWT signing and verification using Node's built-in crypto.
 */
@Injectable()
export class JwtService {
  private readonly logger = new Logger(JwtService.name);
  private readonly secret: string;
  private readonly ttlSeconds: number;

  constructor() {
    const envSecret = process.env.JWT_SECRET?.trim();
    if (envSecret) {
      if (process.env.NODE_ENV === 'production' && envSecret.length < 32) {
        throw new Error(
          'JWT_SECRET must be at least 32 characters in production',
        );
      }
      this.secret = envSecret;
    } else if (process.env.NODE_ENV === 'production') {
      throw new Error('JWT_SECRET environment variable is required');
    } else {
      this.logger.warn(
        'JWT_SECRET is not set; using development fallback secret. Set JWT_SECRET in api/.env.',
      );
      this.secret = DEV_FALLBACK_SECRET;
    }

    const parsedTtl = Number(process.env.JWT_EXPIRES_IN_SECONDS);
    this.ttlSeconds =
      Number.isInteger(parsedTtl) && parsedTtl > 0
        ? parsedTtl
        : DEFAULT_TTL_SECONDS;
  }

  sign(user: { id: number; username: string; role: Role }): string {
    const now = Math.floor(Date.now() / 1000);
    const payload: JwtPayload = {
      sub: user.id,
      username: user.username,
      role: user.role,
      iat: now,
      exp: now + this.ttlSeconds,
    };
    const payloadB64 = Buffer.from(JSON.stringify(payload)).toString(
      'base64url',
    );
    const unsigned = `${JWT_HEADER_B64}.${payloadB64}`;
    const signature = this.computeSignature(unsigned);
    return `${unsigned}.${signature}`;
  }

  verify(token: string): JwtPayload {
    const parts = token.split('.');
    if (parts.length !== 3) {
      throw new UnauthorizedException('Invalid authentication token');
    }
    const [headerB64, payloadB64, signatureB64] = parts;

    let header: unknown;
    try {
      header = JSON.parse(Buffer.from(headerB64, 'base64url').toString('utf8'));
    } catch {
      throw new UnauthorizedException('Invalid authentication token');
    }
    if (
      typeof header !== 'object' ||
      header === null ||
      (header as { alg?: unknown }).alg !== 'HS256' ||
      (header as { typ?: unknown }).typ !== 'JWT'
    ) {
      throw new UnauthorizedException('Unsupported token algorithm');
    }

    const expected = this.computeSignature(`${headerB64}.${payloadB64}`);
    const actualBuf = Buffer.from(signatureB64, 'utf8');
    const expectedBuf = Buffer.from(expected, 'utf8');
    if (
      actualBuf.length !== expectedBuf.length ||
      !timingSafeEqual(actualBuf, expectedBuf)
    ) {
      throw new UnauthorizedException('Invalid authentication token');
    }

    let payload: unknown;
    try {
      payload = JSON.parse(
        Buffer.from(payloadB64, 'base64url').toString('utf8'),
      );
    } catch {
      throw new UnauthorizedException('Invalid authentication token');
    }

    if (
      typeof payload !== 'object' ||
      payload === null ||
      typeof (payload as JwtPayload).sub !== 'number' ||
      !Number.isInteger((payload as JwtPayload).sub) ||
      typeof (payload as JwtPayload).username !== 'string' ||
      typeof (payload as JwtPayload).role !== 'string' ||
      typeof (payload as JwtPayload).exp !== 'number'
    ) {
      throw new UnauthorizedException('Invalid authentication token');
    }

    const typed = payload as JwtPayload;
    const now = Math.floor(Date.now() / 1000);
    if (typed.exp <= now) {
      throw new UnauthorizedException('Authentication token has expired');
    }
    return typed;
  }

  private computeSignature(input: string): string {
    return createHmac('sha256', this.secret).update(input).digest('base64url');
  }
}
