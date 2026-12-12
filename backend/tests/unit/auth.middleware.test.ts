import { describe, it, expect, vi } from 'vitest';
import { Request, Response, NextFunction } from 'express';
import {
  createAuthenticateMiddleware,
  requireAdmin,
} from '../../src/http/middlewares/authMiddleware';
import { AuthTokenPayload, ITokenService } from '../../src/domain/security/ITokenService';
import { ForbiddenError, UnauthorizedError } from '../../src/domain/errors/AppError';
import { AuthenticatedRequest } from '../../src/http/types/AuthenticatedRequest';

class StubTokenService implements ITokenService {
  sign(_payload: AuthTokenPayload): string {
    return 'stub-token';
  }

  verify(token: string): AuthTokenPayload {
    if (token === 'valid-user-token') {
      return { sub: 'u-1', email: 'user@example.com', role: 'USER' };
    }
    if (token === 'valid-admin-token') {
      return { sub: 'a-1', email: 'admin@example.com', role: 'ADMIN' };
    }
    throw new UnauthorizedError('Invalid or expired token');
  }
}

describe('Auth Middlewares (Unit)', () => {
  const authenticate = createAuthenticateMiddleware(new StubTokenService());

  it('rejects requests without an Authorization header with UnauthorizedError', () => {
    const req = { headers: {} } as Request;
    const res = {} as Response;
    const next = vi.fn() as unknown as NextFunction;

    authenticate(req, res, next);

    expect(next).toHaveBeenCalledTimes(1);
    const passedError = (next as unknown as ReturnType<typeof vi.fn>).mock.calls[0]?.[0];
    expect(passedError).toBeInstanceOf(UnauthorizedError);
  });

  it('rejects malformed Authorization headers with UnauthorizedError', () => {
    const req = { headers: { authorization: 'Basic abc123' } } as Request;
    const res = {} as Response;
    const next = vi.fn() as unknown as NextFunction;

    authenticate(req, res, next);

    const passedError = (next as unknown as ReturnType<typeof vi.fn>).mock.calls[0]?.[0];
    expect(passedError).toBeInstanceOf(UnauthorizedError);
  });

  it('attaches authenticated user and proceeds when Bearer token is valid', () => {
    const req = { headers: { authorization: 'Bearer valid-user-token' } } as AuthenticatedRequest;
    const res = {} as Response;
    const next = vi.fn() as unknown as NextFunction;

    authenticate(req, res, next);

    expect(req.user).toEqual({
      id: 'u-1',
      email: 'user@example.com',
      role: 'USER',
    });
    expect(next).toHaveBeenCalledWith();
  });

  it('rejects non-admin users on requireAdmin with ForbiddenError', () => {
    const req = {
      user: { id: 'u-1', email: 'user@example.com', role: 'USER' },
    } as AuthenticatedRequest;
    const res = {} as Response;
    const next = vi.fn() as unknown as NextFunction;

    requireAdmin(req, res, next);

    const passedError = (next as unknown as ReturnType<typeof vi.fn>).mock.calls[0]?.[0];
    expect(passedError).toBeInstanceOf(ForbiddenError);
  });

  it('allows ADMIN users on requireAdmin', () => {
    const req = {
      user: { id: 'a-1', email: 'admin@example.com', role: 'ADMIN' },
    } as AuthenticatedRequest;
    const res = {} as Response;
    const next = vi.fn() as unknown as NextFunction;

    requireAdmin(req, res, next);

    expect(next).toHaveBeenCalledWith();
  });
});
