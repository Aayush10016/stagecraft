import { PrismaClient } from '@prisma/client';
import { loadEnvConfig } from '../../src/config/env';
import { createPrismaClient } from '../../src/config/prisma';

let sharedTestPrisma: PrismaClient | null = null;

export function getTestPrisma(): PrismaClient {
  if (!sharedTestPrisma) {
    const env = loadEnvConfig();
    const databaseName = new URL(env.DATABASE_URL).pathname;
    if (databaseName !== '/event_booking_test') {
      throw new Error(
        'Refusing to run integration tests against a non-test database.'
      );
    }
    sharedTestPrisma = createPrismaClient(env.DATABASE_URL);
  }
  return sharedTestPrisma;
}

export async function resetTestDatabase(prisma: PrismaClient): Promise<void> {
  await prisma.$executeRawUnsafe(
    'TRUNCATE TABLE "bookings", "events", "users" RESTART IDENTITY CASCADE'
  );
}

export async function closeTestDatabase(): Promise<void> {
  if (sharedTestPrisma) {
    await sharedTestPrisma.$disconnect();
    sharedTestPrisma = null;
  }
}
