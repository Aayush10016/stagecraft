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
import { createTestUserAndToken, SeededTestActor } from '../helpers/auth';

describe('Bookings & Seat Inventory API (Integration)', () => {
  let prisma: PrismaClient;
  let app: Express;
  let adminActor: SeededTestActor;
  let userActor: SeededTestActor;
  let secondUserActor: SeededTestActor;

  beforeAll(async () => {
    prisma = getTestPrisma();
    await prisma.$connect();
    const env = loadEnvConfig();
    app = createAppFromConfig(env, prisma);
  });

  beforeEach(async () => {
    await resetTestDatabase(prisma);
    adminActor = await createTestUserAndToken(prisma, { role: 'ADMIN' });
    userActor = await createTestUserAndToken(prisma, { role: 'USER' });
    secondUserActor = await createTestUserAndToken(prisma, { role: 'USER' });
  });

  afterAll(async () => {
    await closeTestDatabase();
  });

  async function seedEvent(overrides: {
    eventCode?: string;
    dateTime?: Date;
    ticketPrice?: string;
    seatsAvailable?: number;
  } = {}) {
    return prisma.event.create({
      data: {
        eventCode: overrides.eventCode ?? 'EVT-BKG-01',
        name: 'Zurich Design Summit',
        venue: 'Kongresshaus',
        category: 'conference',
        dateTime: overrides.dateTime ?? new Date('2027-10-15T18:00:00.000Z'),
        ticketPrice: overrides.ticketPrice ?? '49.99',
        seatsAvailable: overrides.seatsAvailable ?? 10,
      },
    });
  }

  describe('POST /api/events/:id/book', () => {
    it('rejects invalid ticket quantities (0, -2, 1.5, "2", null) with 400 and leaves seats unchanged', async () => {
      const event = await seedEvent({ seatsAvailable: 10 });

      for (const badTickets of [0, -2, 1.5, '2', null]) {
        const res = await request(app)
          .post(`/api/events/${event.id}/book`)
          .set('Authorization', `Bearer ${userActor.token}`)
          .send({ tickets: badTickets });

        expect(res.status).toBe(400);
        expect(res.body.error.code).toBe('VALIDATION_ERROR');
      }

      const freshEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(freshEvent?.seatsAvailable).toBe(10);
    });

    it('rejects booking more tickets than seatsAvailable and leaves seatsAvailable unchanged', async () => {
      const event = await seedEvent({ seatsAvailable: 4 });

      const res = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userActor.token}`)
        .send({ tickets: 5 });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('INSUFFICIENT_SEATS');

      const freshEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(freshEvent?.seatsAvailable).toBe(4);
    });

    it('rejects booking past events with 400', async () => {
      const pastEvent = await seedEvent({
        eventCode: 'EVT-PAST-BKG',
        dateTime: new Date('2020-01-01T10:00:00.000Z'),
        seatsAvailable: 20,
      });

      const res = await request(app)
        .post(`/api/events/${pastEvent.id}/book`)
        .set('Authorization', `Bearer ${userActor.token}`)
        .send({ tickets: 2 });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('EVENT_ALREADY_STARTED');
    });

    it('snapshots immutable totalPrice at booking time even if admin later updates ticketPrice', async () => {
      const event = await seedEvent({ ticketPrice: '19.99', seatsAvailable: 10 });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userActor.token}`)
        .send({ tickets: 3 });

      expect(bookRes.status).toBe(201);
      expect(bookRes.body.booking.totalPrice).toBe('59.97');

      const updateRes = await request(app)
        .put(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminActor.token}`)
        .send({ ticketPrice: '99.00' });
      expect(updateRes.status).toBe(200);

      const myBookingsRes = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userActor.token}`);

      expect(myBookingsRes.status).toBe(200);
      expect(myBookingsRes.body.bookings).toHaveLength(1);
      expect(myBookingsRes.body.bookings[0].totalPrice).toBe('59.97');
      expect(myBookingsRes.body.bookings[0].event.ticketPrice).toBe('99.00');
    });

    it('prevents overselling under concurrent Promise.all requests competing for final seats', async () => {
      const event = await seedEvent({ seatsAvailable: 5, ticketPrice: '30.00' });

      const actors = await Promise.all(
        Array.from({ length: 8 }, () =>
          createTestUserAndToken(prisma, { role: 'USER' })
        )
      );

      // 8 concurrent users each trying to book 2 tickets when only 5 seats exist
      // At most 2 bookings (4 seats) can succeed, leaving exactly 1 seat remaining!
      const responses = await Promise.all(
        actors.map((actor) =>
          request(app)
            .post(`/api/events/${event.id}/book`)
            .set('Authorization', `Bearer ${actor.token}`)
            .send({ tickets: 2 })
        )
      );

      const successes = responses.filter((r) => r.status === 201);
      const conflicts = responses.filter((r) => r.status === 409);

      expect(successes).toHaveLength(2);
      expect(conflicts).toHaveLength(6);

      const freshEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(freshEvent?.seatsAvailable).toBe(1);

      const totalBookedTickets = await prisma.booking.aggregate({
        where: { eventId: event.id, status: 'CONFIRMED' },
        _sum: { tickets: true },
      });
      expect(totalBookedTickets._sum.tickets).toBe(4);
    });
  });

  describe('POST /api/events/:id/add-seats', () => {
    it('atomically increments seatsAvailable for admin and rejects non-admin and invalid counts', async () => {
      const event = await seedEvent({ seatsAvailable: 12 });

      const userForbidden = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${userActor.token}`)
        .send({ seats: 10 });
      expect(userForbidden.status).toBe(403);

      for (const badSeats of [0, -5, 2.5, '10']) {
        const badRes = await request(app)
          .post(`/api/events/${event.id}/add-seats`)
          .set('Authorization', `Bearer ${adminActor.token}`)
          .send({ seats: badSeats });
        expect(badRes.status).toBe(400);
      }

      const okRes = await request(app)
        .post(`/api/events/${event.id}/add-seats`)
        .set('Authorization', `Bearer ${adminActor.token}`)
        .send({ seats: 25 });

      expect(okRes.status).toBe(200);
      expect(okRes.body.event.seatsAvailable).toBe(37);
    });
  });

  describe('GET /api/bookings/me & POST /api/bookings/:id/cancel', () => {
    it('lists only the authenticated user bookings sorted by bookedAt DESC', async () => {
      const event1 = await seedEvent({ eventCode: 'EVT-ME-1', seatsAvailable: 20 });
      const event2 = await seedEvent({ eventCode: 'EVT-ME-2', seatsAvailable: 20 });

      await request(app)
        .post(`/api/events/${event1.id}/book`)
        .set('Authorization', `Bearer ${userActor.token}`)
        .send({ tickets: 1 });
      await request(app)
        .post(`/api/events/${event2.id}/book`)
        .set('Authorization', `Bearer ${userActor.token}`)
        .send({ tickets: 2 });
      await request(app)
        .post(`/api/events/${event1.id}/book`)
        .set('Authorization', `Bearer ${secondUserActor.token}`)
        .send({ tickets: 3 });

      const res = await request(app)
        .get('/api/bookings/me')
        .set('Authorization', `Bearer ${userActor.token}`);

      expect(res.status).toBe(200);
      expect(res.body.bookings).toHaveLength(2);
      expect(res.body.bookings[0].event.eventCode).toBe('EVT-ME-2');
      expect(res.body.bookings[1].event.eventCode).toBe('EVT-ME-1');
    });

    it('enforces owner-only cancellation (even blocking non-owner admin), restores seats, and prevents double cancel', async () => {
      const event = await seedEvent({ seatsAvailable: 10 });

      const bookRes = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userActor.token}`)
        .send({ tickets: 4 });
      const bookingId = bookRes.body.booking.id as string;

      // Another regular user cannot cancel
      const otherUserCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${secondUserActor.token}`);
      expect(otherUserCancel.status).toBe(403);

      // Even an ADMIN who did not place the booking gets 403 Forbidden
      const adminCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${adminActor.token}`);
      expect(adminCancel.status).toBe(403);

      // Owner cancels -> status CANCELLED and seats restored to 10
      const ownerCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userActor.token}`);
      expect(ownerCancel.status).toBe(200);
      expect(ownerCancel.body.booking.status).toBe('CANCELLED');

      const restoredEvent = await prisma.event.findUnique({ where: { id: event.id } });
      expect(restoredEvent?.seatsAvailable).toBe(10);

      // Cancelling twice fails cleanly with 409 without double-restoring seats
      const secondCancel = await request(app)
        .post(`/api/bookings/${bookingId}/cancel`)
        .set('Authorization', `Bearer ${userActor.token}`);
      expect(secondCancel.status).toBe(409);

      const afterSecondCancel = await prisma.event.findUnique({
        where: { id: event.id },
      });
      expect(afterSecondCancel?.seatsAvailable).toBe(10);
    });

    it('rejects cancelling a booking after the event has already started', async () => {
      const event = await seedEvent({
        eventCode: 'EVT-STARTED',
        dateTime: new Date('2020-05-01T18:00:00.000Z'),
        seatsAvailable: 10,
      });

      const directBooking = await prisma.booking.create({
        data: {
          userId: userActor.id,
          eventId: event.id,
          tickets: 2,
          totalPrice: '99.98',
          status: 'CONFIRMED',
        },
      });

      const cancelRes = await request(app)
        .post(`/api/bookings/${directBooking.id}/cancel`)
        .set('Authorization', `Bearer ${userActor.token}`);

      expect(cancelRes.status).toBe(400);
      expect(cancelRes.body.error.code).toBe('EVENT_ALREADY_STARTED');
    });
  });
});
