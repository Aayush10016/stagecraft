import { loadEnvConfig } from './config/env';
import { createPrismaClient } from './config/prisma';
import { createAppFromConfig } from './app';

async function startServer(): Promise<void> {
  const env = loadEnvConfig();
  const prisma = createPrismaClient(env.DATABASE_URL);

  await prisma.$connect();

  const app = createAppFromConfig(env, prisma);

  const server = app.listen(env.PORT, () => {
    console.log(`Box Office API listening on port ${env.PORT}`);
  });

  const shutdown = async (signal: string): Promise<void> => {
    console.log(`Received ${signal}, shutting down gracefully...`);
    server.close(async () => {
      await prisma.$disconnect();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

startServer().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
