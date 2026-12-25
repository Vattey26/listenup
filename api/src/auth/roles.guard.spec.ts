import { type ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { SafeUser } from '../common/types.js';
import { RolesGuard } from './roles.guard.js';

function makeContext(user?: SafeUser): ExecutionContext {
  return {
    getHandler: () => (() => undefined),
    getClass: () => class TestController {},
    switchToHttp: () => ({
      getRequest: () => ({ user }),
    }),
  } as unknown as ExecutionContext;
}

const makeUser = (overrides: Partial<SafeUser> = {}): SafeUser => ({
  id: 1,
  username: 'user_01',
  role: 'MEMBER',
  approved: true,
  active: true,
  createdAt: new Date(),
  ...overrides,
});

describe('RolesGuard', () => {
  it('blocks ADMIN from MEMBER/VOLUNTEER-only conversation routes', () => {
    const reflector = {
      getAllAndOverride: vi.fn((key: string) =>
        key === 'roles' ? ['MEMBER', 'VOLUNTEER'] : undefined,
      ),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    expect(() => guard.canActivate(makeContext(makeUser({ role: 'ADMIN' })))).toThrow(
      ForbiddenException,
    );
  });

  it('allows approved VOLUNTEER when role and approval are required', () => {
    const reflector = {
      getAllAndOverride: vi.fn((key: string) =>
        key === 'roles' ? ['VOLUNTEER'] : key === 'requireApproved' ? true : undefined,
      ),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    expect(
      guard.canActivate(makeContext(makeUser({ role: 'VOLUNTEER', approved: true }))),
    ).toBe(true);
  });

  it('blocks unapproved VOLUNTEER when approval is required', () => {
    const reflector = {
      getAllAndOverride: vi.fn((key: string) =>
        key === 'roles' ? ['VOLUNTEER'] : key === 'requireApproved' ? true : undefined,
      ),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    expect(() =>
      guard.canActivate(makeContext(makeUser({ role: 'VOLUNTEER', approved: false }))),
    ).toThrow('Your volunteer account is waiting for admin approval');
  });
});
