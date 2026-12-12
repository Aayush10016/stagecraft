import { describe, it, expect, beforeEach } from 'vitest';
import { AuthService } from '../../src/services/AuthService';
import { IUserRepository } from '../../src/domain/repositories/IUserRepository';
import { IPasswordHasher } from '../../src/domain/security/IPasswordHasher';
import { AuthTokenPayload, ITokenService } from '../../src/domain/security/ITokenService';
import { CreateUserInput, User } from '../../src/domain/entities/User';
import { ConflictError, UnauthorizedError } from '../../src/domain/errors/AppError';

class InMemoryUserRepository implements IUserRepository {
  private users: User[] = [];
  private idCounter = 1;

  async findByEmail(normalizedEmail: string): Promise<User | null> {
    return this.users.find((user) => user.email === normalizedEmail) ?? null;
  }

  async findById(id: string): Promise<User | null> {
    return this.users.find((user) => user.id === id) ?? null;
  }

  async create(input: CreateUserInput): Promise<User> {
    const user: User = {
      id: `user-${this.idCounter++}`,
      name: input.name,
      email: input.email,
      passwordHash: input.passwordHash,
      role: input.role ?? 'USER',
      createdAt: new Date('2026-01-01T00:00:00.000Z'),
    };
    this.users.push(user);
    return user;
  }
}

class FakePasswordHasher implements IPasswordHasher {
  async hash(plainTextPassword: string): Promise<string> {
    return `hashed:${plainTextPassword}`;
  }

  async compare(plainTextPassword: string, passwordHash: string): Promise<boolean> {
    return passwordHash === `hashed:${plainTextPassword}`;
  }
}

class FakeTokenService implements ITokenService {
  sign(payload: AuthTokenPayload): string {
    return `token:${payload.sub}:${payload.email}:${payload.role}`;
  }

  verify(token: string): AuthTokenPayload {
    const parts = token.split(':');
    if (parts.length !== 4 || parts[0] !== 'token') {
      throw new Error('Invalid fake token');
    }
    return {
      sub: parts[1]!,
      email: parts[2]!,
      role: parts[3] as 'USER' | 'ADMIN',
    };
  }
}

describe('AuthService (Unit)', () => {
  let userRepository: InMemoryUserRepository;
  let passwordHasher: FakePasswordHasher;
  let tokenService: FakeTokenService;
  let authService: AuthService;

  beforeEach(() => {
    userRepository = new InMemoryUserRepository();
    passwordHasher = new FakePasswordHasher();
    tokenService = new FakeTokenService();
    authService = new AuthService(userRepository, passwordHasher, tokenService);
  });

  describe('register', () => {
    it('normalizes email to lowercase, hashes password, assigns USER role, and returns token', async () => {
      const result = await authService.register({
        name: '  Elena Rostova  ',
        email: '  Elena.Rostova@Example.COM  ',
        password: 'StrongPassword123!',
      });

      expect(result.user).toEqual({
        id: 'user-1',
        name: 'Elena Rostova',
        email: 'elena.rostova@example.com',
        role: 'USER',
        createdAt: new Date('2026-01-01T00:00:00.000Z'),
      });
      expect(result.user).not.toHaveProperty('passwordHash');
      expect(result.token).toBe('token:user-1:elena.rostova@example.com:USER');

      const stored = await userRepository.findByEmail('elena.rostova@example.com');
      expect(stored?.passwordHash).toBe('hashed:StrongPassword123!');
    });

    it('rejects duplicate email regardless of casing with ConflictError', async () => {
      await authService.register({
        name: 'Elena',
        email: 'elena@example.com',
        password: 'StrongPassword123!',
      });

      await expect(
        authService.register({
          name: 'Another Elena',
          email: 'ELENA@EXAMPLE.COM',
          password: 'AnotherPassword123!',
        })
      ).rejects.toThrow(ConflictError);
    });
  });

  describe('login', () => {
    beforeEach(async () => {
      await userRepository.create({
        name: 'Marco Bellini',
        email: 'marco@example.com',
        passwordHash: 'hashed:CorrectPass123!',
        role: 'ADMIN',
      });
    });

    it('authenticates valid credentials with case-insensitive email and returns token', async () => {
      const result = await authService.login({
        email: '  MARCO@example.com ',
        password: 'CorrectPass123!',
      });

      expect(result.user.email).toBe('marco@example.com');
      expect(result.user.role).toBe('ADMIN');
      expect(result.user).not.toHaveProperty('passwordHash');
      expect(result.token).toBe('token:user-1:marco@example.com:ADMIN');
    });

    it('rejects unknown email and wrong password with identical generic UnauthorizedError', async () => {
      let unknownEmailError: unknown;
      let wrongPasswordError: unknown;

      try {
        await authService.login({
          email: 'nobody@example.com',
          password: 'CorrectPass123!',
        });
      } catch (error) {
        unknownEmailError = error;
      }

      try {
        await authService.login({
          email: 'marco@example.com',
          password: 'WrongPassword!',
        });
      } catch (error) {
        wrongPasswordError = error;
      }

      expect(unknownEmailError).toBeInstanceOf(UnauthorizedError);
      expect(wrongPasswordError).toBeInstanceOf(UnauthorizedError);
      expect((unknownEmailError as UnauthorizedError).message).toBe(
        (wrongPasswordError as UnauthorizedError).message
      );
    });
  });
});
