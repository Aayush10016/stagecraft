import { describe, it, expect, beforeAll, beforeEach, afterAll } from 'vitest';
import request from 'supertest';
import { Express } from 'express';
import { PrismaClient } from '@prisma/client';
import { loadEnvConfig } from '../../src/config/env';
import { createAppFromConfig } from '../../src/app';
import {
  closeTestDatabase,
  getTestPrisma,
  resetTestDatabase,
} from '../helpers/db';

describe('Auth API (Integration)', () => {
  let prisma: PrismaClient;
  let app: Express;

  beforeAll(async () => {
    prisma = getTestPrisma();
    await prisma.$connect();
    const env = loadEnvConfig();
    app = createAppFromConfig(env, prisma);
  });

  beforeEach(async () => {
    await resetTestDatabase(prisma);
  });

  afterAll(async () => {
    await closeTestDatabase();
  });

  describe('POST /api/auth/register', () => {
    it('registers a standard USER, normalizes email, and returns JWT without passwordHash', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Clara Schumann',
          email: 'Clara.Schumann@Example.COM',
          password: 'Password123!',
        });

      expect(response.status).toBe(201);
      expect(response.body.token).toEqual(expect.any(String));
      expect(response.body.user).toMatchObject({
        name: 'Clara Schumann',
        email: 'clara.schumann@example.com',
        role: 'USER',
      });
      expect(response.body.user).not.toHaveProperty('passwordHash');

      const dbUser = await prisma.user.findUnique({
        where: { email: 'clara.schumann@example.com' },
      });
      expect(dbUser).not.toBeNull();
      expect(dbUser?.role).toBe('USER');
    });

    it('prevents role self-escalation when role=ADMIN is supplied on register', async () => {
      const response = await request(app)
        .post('/api/auth/register')
        .send({
          name: 'Sneaky Escalator',
          email: 'sneaky@example.com',
          password: 'Password123!',
          role: 'ADMIN',
        });

      expect(response.status).toBe(201);
      expect(response.body.user.role).toBe('USER');

      const dbUser = await prisma.user.findUnique({
        where: { email: 'sneaky@example.com' },
      });
      expect(dbUser?.role).toBe('USER');
    });

    it('rejects duplicate email with 409 Conflict and standard error envelope', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'First User',
        email: 'duplicate@example.com',
        password: 'Password123!',
      });

      const response = await request(app).post('/api/auth/register').send({
        name: 'Second User',
        email: 'DUPLICATE@example.com',
        password: 'Password123!',
      });

      expect(response.status).toBe(409);
      expect(response.body).toEqual({
        error: {
          code: expect.any(String),
          message: expect.any(String),
          details: expect.any(Array),
        },
      });
    });

    it('rejects invalid registration payload with 400 ValidationError', async () => {
      const response = await request(app).post('/api/auth/register').send({
        name: '',
        email: 'not-an-email',
        password: '123',
      });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(response.body.error.details.length).toBeGreaterThan(0);
    });

    it('rejects whitespace-only name and whitespace-only password with 400 ValidationError', async () => {
      const response = await request(app).post('/api/auth/register').send({
        name: '   ',
        email: 'valid@example.com',
        password: '        ',
      });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(response.body.error.details.length).toBeGreaterThanOrEqual(2);
    });
  });

  describe('POST /api/auth/login', () => {
    beforeEach(async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Franz Liszt',
        email: 'franz@example.com',
        password: 'Password123!',
      });
    });

    it('returns 200 with user and valid JWT on valid credentials', async () => {
      const response = await request(app).post('/api/auth/login').send({
        email: 'FRANZ@example.com',
        password: 'Password123!',
      });

      expect(response.status).toBe(200);
      expect(response.body.token).toEqual(expect.any(String));
      expect(response.body.user).toMatchObject({
        name: 'Franz Liszt',
        email: 'franz@example.com',
        role: 'USER',
      });
      expect(response.body.user).not.toHaveProperty('passwordHash');
    });

    it('rejects invalid password and unknown email with 401 and identical generic error message', async () => {
      const wrongPassRes = await request(app).post('/api/auth/login').send({
        email: 'franz@example.com',
        password: 'WrongPassword!',
      });

      const unknownEmailRes = await request(app).post('/api/auth/login').send({
        email: 'unknown@example.com',
        password: 'Password123!',
      });

      expect(wrongPassRes.status).toBe(401);
      expect(unknownEmailRes.status).toBe(401);
      expect(wrongPassRes.body.error.message).toBe(unknownEmailRes.body.error.message);
    });
  });

  describe('GET /api/auth/me (Protected JWT Middleware)', () => {
    it('rejects missing or invalid JWT with 401 Unauthorized', async () => {
      const noTokenRes = await request(app).get('/api/auth/me');
      expect(noTokenRes.status).toBe(401);

      const badTokenRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid.jwt.token');
      expect(badTokenRes.status).toBe(401);
    });

    it('returns authenticated user profile when valid JWT is provided', async () => {
      const registerRes = await request(app).post('/api/auth/register').send({
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        password: 'Password123!',
      });

      const meRes = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${registerRes.body.token}`);

      expect(meRes.status).toBe(200);
      expect(meRes.body.user).toMatchObject({
        name: 'Ada Lovelace',
        email: 'ada@example.com',
        role: 'USER',
      });
      expect(meRes.body.user).not.toHaveProperty('passwordHash');
    });
  });
});
