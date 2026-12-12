import { UserRole } from '../entities/User';

export interface AuthTokenPayload {
  sub: string;
  email: string;
  role: UserRole;
}

export interface ITokenService {
  sign(payload: AuthTokenPayload): string;
  verify(token: string): AuthTokenPayload;
}
