import express, { Express } from 'express';
import { createAppFromConfig } from './backend/src/app';
import { loadEnvConfig } from './backend/src/config/env';
import { createPrismaClient } from './backend/src/config/prisma';

const app = express();
const frontendAssets: Record<string, string> = require('./frontend-assets.json');
let boxOffice: Express | undefined;

app.get('/assets/:asset', (req, res) => {
  const asset = frontendAssets[`assets/${req.params.asset}`];
  if (!asset) {
    res.sendStatus(404);
    return;
  }

  res.set('Cache-Control', 'public, max-age=31536000, immutable');
  res.type(req.params.asset).send(Buffer.from(asset, 'base64'));
});

app.get(/^\/(?!api(?:\/|$))/, (_req, res) => {
  res.set('Cache-Control', 'no-cache');
  res.type('html').send(Buffer.from(frontendAssets['index.html'], 'base64'));
});

app.use((req, res, next) => {
  if (!process.env.DATABASE_URL || !process.env.JWT_SECRET) {
    res.status(503).json({
      error: {
        code: 'SERVICE_UNAVAILABLE',
        message: 'The box office database is not configured.',
        details: [],
      },
    });
    return;
  }

  if (!boxOffice) {
    const env = loadEnvConfig();
    boxOffice = createAppFromConfig(env, createPrismaClient(env.DATABASE_URL));
  }

  boxOffice(req, res, next);
});

export default app;
