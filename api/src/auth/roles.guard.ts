import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Role } from '../generated/prisma/client.js';
import type { AuthenticatedRequest } from '../common/types.js';
import { REQUIRE_APPROVED_KEY, ROLES_KEY } from './decorators.js';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<Role[] | undefined>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );
    const requireApproved = this.reflector.getAllAndOverride<
      boolean | undefined
    >(REQUIRE_APPROVED_KEY, [context.getHandler(), context.getClass()]);

    if (!requiredRoles?.length && !requireApproved) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = request.user;
    if (!user) {
      throw new UnauthorizedException('Authentication required');
    }

    if (requiredRoles?.length && !requiredRoles.includes(user.role)) {
      throw new ForbiddenException(
        'You do not have permission to access this resource',
      );
    }

    if (requireApproved && !user.approved) {
      throw new ForbiddenException(
        'Your volunteer account is waiting for admin approval',
      );
    }

    return true;
  }
}
