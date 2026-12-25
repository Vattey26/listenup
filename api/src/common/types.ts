import type { Request } from 'express';
import type { Role } from '../generated/prisma/client.js';

export const SAFE_USER_SELECT = {
  id: true,
  username: true,
  role: true,
  approved: true,
  active: true,
  createdAt: true,
} as const;

export interface SafeUser {
  id: number;
  username: string;
  role: Role;
  approved: boolean;
  active: boolean;
  createdAt: Date;
}

export interface AuthenticatedRequest extends Request {
  user?: SafeUser;
}

export function isPrismaErrorCode(error: unknown, code: string): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    (error as { code?: unknown }).code === code
  );
}
