import { PrismaClient, Role } from '@prisma/client';
import { loadEnvConfig } from '../../src/config/env';
import { BcryptPasswordHasher } from '../../src/infrastructure/security/BcryptPasswordHasher';
import { JwtTokenService } from '../../src/infrastructure/security/JwtTokenService';

export interface SeededTestActor {
  id: string;
  name: string;
  email: string;
  role: Role;
  token: string;
}

export async function createTestUserAndToken(
  prisma: PrismaClient,
  options: {
    name?: string;
    email?: string;
    password?: string;
    role?: Role;
  } = {}
): Promise<SeededTestActor> {
  const env = loadEnvConfig();
  const hasher = new BcryptPasswordHasher(4);
  const tokenService = new JwtTokenService(env.JWT_SECRET, env.JWT_EXPIRES_IN);

  const role = options.role ?? 'USER';
  const uniqueSuffix = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const email = (
    options.email ?? `${role.toLowerCase()}-${uniqueSuffix}@example.com`
  )
    .trim()
    .toLowerCase();
  const name = options.name ?? (role === 'ADMIN' ? 'Box Office Admin' : 'Box Office Patron');
  const passwordHash = await hasher.hash(options.password ?? 'Password123!');

  const user = await prisma.user.create({
    data: {
      name,
      email,
      passwordHash,
      role,
    },
  });

  const token = tokenService.sign({
    sub: user.id,
    email: user.email,
    role: user.role,
  });

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    token,
  };
}
