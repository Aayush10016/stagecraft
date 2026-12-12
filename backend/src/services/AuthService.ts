import { PublicUser, toPublicUser } from '../domain/entities/User';
import { ConflictError, UnauthorizedError } from '../domain/errors/AppError';
import { IUserRepository } from '../domain/repositories/IUserRepository';
import { IPasswordHasher } from '../domain/security/IPasswordHasher';
import { ITokenService } from '../domain/security/ITokenService';
import { normalizeEmail } from '../domain/utils/normalize';

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

export interface AuthResult {
  user: PublicUser;
  token: string;
}

const INVALID_CREDENTIALS_MESSAGE = 'Invalid email or password';

export class AuthService {
  constructor(
    private readonly userRepository: IUserRepository,
    private readonly passwordHasher: IPasswordHasher,
    private readonly tokenService: ITokenService
  ) {}

  async register(input: RegisterInput): Promise<AuthResult> {
    const normalizedEmail = normalizeEmail(input.email);
    const trimmedName = input.name.trim();

    const existingUser = await this.userRepository.findByEmail(normalizedEmail);
    if (existingUser) {
      throw new ConflictError(
        'An account with this email already exists',
        'EMAIL_ALREADY_EXISTS'
      );
    }

    const passwordHash = await this.passwordHasher.hash(input.password);
    const createdUser = await this.userRepository.create({
      name: trimmedName,
      email: normalizedEmail,
      passwordHash,
      role: 'USER',
    });

    const token = this.tokenService.sign({
      sub: createdUser.id,
      email: createdUser.email,
      role: createdUser.role,
    });

    return {
      user: toPublicUser(createdUser),
      token,
    };
  }

  async login(input: LoginInput): Promise<AuthResult> {
    const normalizedEmail = normalizeEmail(input.email);
    const user = await this.userRepository.findByEmail(normalizedEmail);
    if (!user) {
      throw new UnauthorizedError(
        INVALID_CREDENTIALS_MESSAGE,
        'INVALID_CREDENTIALS'
      );
    }

    const isPasswordValid = await this.passwordHasher.compare(
      input.password,
      user.passwordHash
    );
    if (!isPasswordValid) {
      throw new UnauthorizedError(
        INVALID_CREDENTIALS_MESSAGE,
        'INVALID_CREDENTIALS'
      );
    }

    const token = this.tokenService.sign({
      sub: user.id,
      email: user.email,
      role: user.role,
    });

    return {
      user: toPublicUser(user),
      token,
    };
  }

  async getCurrentUser(userId: string): Promise<PublicUser> {
    const user = await this.userRepository.findById(userId);
    if (!user) {
      throw new UnauthorizedError(
        'Authenticated user account was not found',
        'INVALID_CREDENTIALS'
      );
    }

    return toPublicUser(user);
  }
}
