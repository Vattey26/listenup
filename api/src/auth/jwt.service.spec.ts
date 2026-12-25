import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from './jwt.service.js';

describe('JwtService', () => {
  const originalSecret = process.env.JWT_SECRET;
  const originalTtl = process.env.JWT_EXPIRES_IN_SECONDS;

  beforeEach(() => {
    process.env.JWT_SECRET = 'test-secret-key-that-is-at-least-32-chars-long';
    process.env.JWT_EXPIRES_IN_SECONDS = '3600';
  });

  afterEach(() => {
    if (originalSecret === undefined) delete process.env.JWT_SECRET;
    else process.env.JWT_SECRET = originalSecret;
    if (originalTtl === undefined) delete process.env.JWT_EXPIRES_IN_SECONDS;
    else process.env.JWT_EXPIRES_IN_SECONDS = originalTtl;
  });

  it('signs and verifies a valid HS256 JWT', () => {
    const jwt = new JwtService();
    const token = jwt.sign({ id: 7, username: 'member_01', role: 'MEMBER' });
    expect(token.split('.')).toHaveLength(3);

    const payload = jwt.verify(token);
    expect(payload.sub).toBe(7);
    expect(payload.username).toBe('member_01');
    expect(payload.role).toBe('MEMBER');
    expect(payload.exp).toBeGreaterThan(payload.iat);
  });

  it('rejects a tampered signature', () => {
    const jwt = new JwtService();
    const token = jwt.sign({ id: 1, username: 'member_01', role: 'MEMBER' });
    const [header, payload, sig] = token.split('.');
    const tampered = `${header}.${payload}.${sig.slice(0, -1)}${sig.endsWith('a') ? 'b' : 'a'}`;

    expect(() => jwt.verify(tampered)).toThrow(UnauthorizedException);
  });

  it('rejects a token signed with a different secret', () => {
    const jwt1 = new JwtService();
    const token = jwt1.sign({ id: 1, username: 'member_01', role: 'MEMBER' });

    process.env.JWT_SECRET = 'another-completely-different-secret-32-chars';
    const jwt2 = new JwtService();

    expect(() => jwt2.verify(token)).toThrow(UnauthorizedException);
  });

  it('rejects an expired token', () => {
    const jwt = new JwtService();
    vi.useFakeTimers();
    try {
      vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
      const token = jwt.sign({ id: 1, username: 'member_01', role: 'MEMBER' });

      vi.setSystemTime(new Date('2026-01-01T02:00:00Z'));
      expect(() => jwt.verify(token)).toThrow('Authentication token has expired');
    } finally {
      vi.useRealTimers();
    }
  });

  it('rejects an unsupported alg header (e.g. none)', () => {
    const jwt = new JwtService();
    const header = Buffer.from(JSON.stringify({ alg: 'none', typ: 'JWT' })).toString('base64url');
    const payload = Buffer.from(
      JSON.stringify({
        sub: 1,
        username: 'admin_01',
        role: 'ADMIN',
        iat: Math.floor(Date.now() / 1000),
        exp: Math.floor(Date.now() / 1000) + 3600,
      }),
    ).toString('base64url');

    expect(() => jwt.verify(`${header}.${payload}.`)).toThrow(UnauthorizedException);
  });
});
