import express, { Express } from 'express';
import cors from 'cors';
import { PrismaClient } from '@prisma/client';
import { EnvConfig } from './config/env';
import { ITokenService } from './domain/security/ITokenService';
import { AuthService } from './services/AuthService';
import { EventService } from './services/EventService';
import { BookingService } from './services/BookingService';
import { PrismaUserRepository } from './infrastructure/repositories/PrismaUserRepository';
import { PrismaEventRepository } from './infrastructure/repositories/PrismaEventRepository';
import { PrismaBookingRepository } from './infrastructure/repositories/PrismaBookingRepository';
import { BcryptPasswordHasher } from './infrastructure/security/BcryptPasswordHasher';
import { JwtTokenService } from './infrastructure/security/JwtTokenService';
import { AuthController } from './http/controllers/AuthController';
import { EventController } from './http/controllers/EventController';
import { BookingController } from './http/controllers/BookingController';
import { createAuthenticateMiddleware } from './http/middlewares/authMiddleware';
import { errorHandler } from './http/middlewares/errorHandler';
import { createAuthRouter } from './http/routes/auth.routes';
import { createEventRouter } from './http/routes/event.routes';
import { createBookingRouter } from './http/routes/booking.routes';

export interface AppDependencies {
  corsOrigin: string;
  authService: AuthService;
  eventService: EventService;
  bookingService: BookingService;
  tokenService: ITokenService;
}

export function createApp(deps: AppDependencies): Express {
  const app = express();

  const allowedOrigins = deps.corsOrigin
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  app.use(
    cors({
      origin: allowedOrigins.length <= 1 ? allowedOrigins[0] : allowedOrigins,
    })
  );
  app.use(express.json());

  const authenticate = createAuthenticateMiddleware(deps.tokenService);
  const authController = new AuthController(deps.authService);
  const eventController = new EventController(deps.eventService);
  const bookingController = new BookingController(deps.bookingService);

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  app.use('/api/auth', createAuthRouter(authController, authenticate));
  app.use(
    '/api/events',
    createEventRouter(eventController, bookingController, authenticate)
  );
  app.use('/api/bookings', createBookingRouter(bookingController, authenticate));

  app.use((_req, res) => {
    res.status(404).json({
      error: {
        code: 'ROUTE_NOT_FOUND',
        message: 'Requested endpoint does not exist',
        details: [],
      },
    });
  });

  app.use(errorHandler);
  return app;
}

export function createAppFromConfig(
  env: EnvConfig,
  prisma: PrismaClient
): Express {
  const userRepository = new PrismaUserRepository(prisma);
  const eventRepository = new PrismaEventRepository(prisma);
  const bookingRepository = new PrismaBookingRepository(prisma);
  const passwordHasher = new BcryptPasswordHasher();
  const tokenService = new JwtTokenService(env.JWT_SECRET, env.JWT_EXPIRES_IN);

  const authService = new AuthService(
    userRepository,
    passwordHasher,
    tokenService
  );
  const eventService = new EventService(eventRepository);
  const bookingService = new BookingService(bookingRepository, eventRepository);

  return createApp({
    corsOrigin: env.CORS_ORIGIN,
    authService,
    eventService,
    bookingService,
    tokenService,
  });
}
