import { describe, expect, it } from 'vitest';
import { TokenService } from '../../src/services/tokenService.js';

describe('TokenService', () => {
  const tokenService = new TokenService('unit-test-secret-key', '1h');

  it('signs and verifies an auth token payload', () => {
    const token = tokenService.sign({
      userId: 'user-123',
      email: 'alice@example.com',
      role: 'user',
      name: 'Alice'
    });

    const decoded = tokenService.verify(token);
    expect(decoded.userId).toBe('user-123');
    expect(decoded.email).toBe('alice@example.com');
    expect(decoded.role).toBe('user');
    expect(decoded.name).toBe('Alice');
  });

  it('throws UnauthorizedError when verifying a tampered or wrong-secret token', () => {
    const otherService = new TokenService('different-secret', '1h');
    const foreignToken = otherService.sign({
      userId: 'user-123',
      email: 'alice@example.com',
      role: 'admin',
      name: 'Alice'
    });

    expect(() => tokenService.verify(foreignToken)).toThrow(/invalid|expired/i);
    expect(() => tokenService.verify('not.a.jwt')).toThrow(/invalid|expired/i);
  });
});
