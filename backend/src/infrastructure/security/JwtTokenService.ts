import jwt, { SignOptions } from 'jsonwebtoken';
import { UnauthorizedError } from '../../domain/errors/AppError';
import { AuthTokenPayload, ITokenService } from '../../domain/security/ITokenService';

export class JwtTokenService implements ITokenService {
  constructor(
    private readonly secret: string,
    private readonly expiresIn: string
  ) {}

  sign(payload: AuthTokenPayload): string {
    const options: SignOptions = {
      expiresIn: this.expiresIn as SignOptions['expiresIn'],
    };
    return jwt.sign(payload, this.secret, options);
  }

  verify(token: string): AuthTokenPayload {
    try {
      const decoded = jwt.verify(token, this.secret);
      if (
        typeof decoded !== 'object' ||
        decoded === null ||
        typeof decoded.sub !== 'string' ||
        typeof decoded.email !== 'string' ||
        (decoded.role !== 'USER' && decoded.role !== 'ADMIN')
      ) {
        throw new UnauthorizedError(
          'Invalid authentication token payload',
          'INVALID_TOKEN'
        );
      }

      return {
        sub: decoded.sub,
        email: decoded.email,
        role: decoded.role,
      };
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        throw error;
      }
      throw new UnauthorizedError(
        'Invalid or expired authentication token',
        'INVALID_TOKEN'
      );
    }
  }
}
