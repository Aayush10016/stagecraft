import { describe, it, expect } from 'vitest';
import { JwtTokenService } from '../../src/infrastructure/security/JwtTokenService';
import { UnauthorizedError } from '../../src/domain/errors/AppError';

describe('JwtTokenService (Unit)', () => {
  const secret = 'unit-test-secret-must-be-at-least-32-chars';

  it('signs and verifies a valid token payload round-trip', () => {
    const service = new JwtTokenService(secret, '1h');
    const token = service.sign({
      sub: 'user-123',
      email: 'clara@example.com',
      role: 'ADMIN',
    });

    const decoded = service.verify(token);
    expect(decoded).toEqual({
      sub: 'user-123',
      email: 'clara@example.com',
      role: 'ADMIN',
    });
  });

  it('rejects tokens signed with a different secret', () => {
    const signer = new JwtTokenService(secret, '1h');
    const verifier = new JwtTokenService('a-completely-different-secret-32-chars', '1h');

    const token = signer.sign({
      sub: 'user-123',
      email: 'clara@example.com',
      role: 'USER',
    });

    expect(() => verifier.verify(token)).toThrow(UnauthorizedError);
  });

  it('rejects expired tokens with UnauthorizedError', () => {
    const service = new JwtTokenService(secret, '-1s');
    const token = service.sign({
      sub: 'user-123',
      email: 'clara@example.com',
      role: 'USER',
    });

    expect(() => service.verify(token)).toThrow(UnauthorizedError);
  });

  it('rejects malformed JWT strings with UnauthorizedError', () => {
    const service = new JwtTokenService(secret, '1h');
    expect(() => service.verify('not.a.valid.jwt')).toThrow(UnauthorizedError);
  });
});
