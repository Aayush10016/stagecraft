import { RequestHandler } from 'express';
import { ForbiddenError, UnauthorizedError } from '../../domain/errors/AppError';
import { ITokenService } from '../../domain/security/ITokenService';
import { AuthenticatedRequest } from '../types/AuthenticatedRequest';

export function createAuthenticateMiddleware(
  tokenService: ITokenService
): RequestHandler {
  return (req, _res, next) => {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      next(
        new UnauthorizedError(
          'Missing or invalid Authorization Bearer token',
          'UNAUTHORIZED'
        )
      );
      return;
    }

    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      next(
        new UnauthorizedError(
          'Missing or invalid Authorization Bearer token',
          'UNAUTHORIZED'
        )
      );
      return;
    }

    try {
      const payload = tokenService.verify(token);
      (req as AuthenticatedRequest).user = {
        id: payload.sub,
        email: payload.email,
        role: payload.role,
      };
      next();
    } catch (error) {
      next(error);
    }
  };
}

export const requireAdmin: RequestHandler = (req, _res, next) => {
  const authenticatedReq = req as AuthenticatedRequest;
  if (!authenticatedReq.user) {
    next(new UnauthorizedError('Authentication required', 'UNAUTHORIZED'));
    return;
  }

  if (authenticatedReq.user.role !== 'ADMIN') {
    next(
      new ForbiddenError(
        'Admin privileges are required to perform this action',
        'ADMIN_REQUIRED'
      )
    );
    return;
  }

  next();
};
