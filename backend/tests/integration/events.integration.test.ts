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

describe('Events API (Integration)', () => {
  let prisma: PrismaClient;
  let app: Express;
  let adminActor: SeededTestActor;
  let userActor: SeededTestActor;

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
  });

  afterAll(async () => {
    await closeTestDatabase();
  });

  describe('Auth & RBAC enforcement', () => {
    it('rejects unauthenticated access to event routes with 401', async () => {
      const listRes = await request(app).get('/api/events');
      const searchRes = await request(app).get('/api/events/search');
      const createRes = await request(app).post('/api/events').send({});

      expect(listRes.status).toBe(401);
      expect(searchRes.status).toBe(401);
      expect(createRes.status).toBe(401);
    });

    it('rejects non-admin users on POST, PUT, and DELETE /api/events with 403', async () => {
      const fakeId = '11111111-1111-4111-8111-111111111111';

      const postRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${userActor.token}`)
        .send({
          eventCode: 'EVT-TEST-01',
          name: 'Blocked Event',
          venue: 'Main Hall',
          category: 'concert',
          dateTime: '2027-06-01T19:00:00.000Z',
          ticketPrice: 25,
          seatsAvailable: 50,
        });

      const putRes = await request(app)
        .put(`/api/events/${fakeId}`)
        .set('Authorization', `Bearer ${userActor.token}`)
        .send({ name: 'Blocked Update' });

      const deleteRes = await request(app)
        .delete(`/api/events/${fakeId}`)
        .set('Authorization', `Bearer ${userActor.token}`);

      expect(postRes.status).toBe(403);
      expect(putRes.status).toBe(403);
      expect(deleteRes.status).toBe(403);
    });
  });

  describe('POST /api/events', () => {
    it('creates a new event as admin, normalizes eventCode, and stores Decimal price', async () => {
      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminActor.token}`)
        .send({
          eventCode: ' evt-con-204 ',
          name: 'Kraftwerk 3D Concert',
          venue: 'Kunsthalle Zurich',
          category: 'CONCERT',
          dateTime: '2027-07-15T20:00:00.000Z',
          ticketPrice: 79.5,
          seatsAvailable: 250,
        });

      expect(response.status).toBe(201);
      expect(response.body.event).toMatchObject({
        eventCode: 'EVT-CON-204',
        name: 'Kraftwerk 3D Concert',
        venue: 'Kunsthalle Zurich',
        category: 'concert',
        ticketPrice: '79.50',
        seatsAvailable: 250,
      });
    });

    it('rejects duplicate eventCode (case-insensitive) with 409 Conflict', async () => {
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminActor.token}`)
        .send({
          eventCode: 'EVT-UNIQ-1',
          name: 'Event One',
          venue: 'Venue A',
          category: 'conference',
          dateTime: '2027-08-01T09:00:00.000Z',
          ticketPrice: 150,
          seatsAvailable: 100,
        });

      const duplicateRes = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminActor.token}`)
        .send({
          eventCode: ' evt-uniq-1 ',
          name: 'Event Two',
          venue: 'Venue B',
          category: 'conference',
          dateTime: '2027-09-01T09:00:00.000Z',
          ticketPrice: 150,
          seatsAvailable: 100,
        });

      expect(duplicateRes.status).toBe(409);
      expect(duplicateRes.body.error.code).toBe('EVENT_CODE_EXISTS');
    });

    it('rejects negative price or fractional/negative seats with 400', async () => {
      const response = await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminActor.token}`)
        .send({
          eventCode: 'EVT-BAD-1',
          name: 'Bad Event',
          venue: 'Venue',
          category: 'sports',
          dateTime: '2027-08-01T09:00:00.000Z',
          ticketPrice: -10,
          seatsAvailable: 12.5,
        });

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });
  });

  describe('GET /api/events & GET /api/events/search', () => {
    beforeEach(async () => {
      await prisma.event.createMany({
        data: [
          {
            eventCode: 'EVT-PAST-01',
            name: 'Past Jazz Night',
            venue: 'Blue Note',
            category: 'concert',
            dateTime: new Date('2020-01-10T20:00:00.000Z'),
            ticketPrice: '40.00',
            seatsAvailable: 20,
          },
          {
            eventCode: 'EVT-CONF-02',
            name: 'Swiss Systems Conf',
            venue: 'ETH Zurich Auditorium',
            category: 'conference',
            dateTime: new Date('2027-09-20T09:00:00.000Z'),
            ticketPrice: '240.00',
            seatsAvailable: 150,
          },
          {
            eventCode: 'EVT-CON-01',
            name: 'Minimalist Synth Night',
            venue: 'Tonhalle Maag',
            category: 'concert',
            dateTime: new Date('2027-05-10T20:00:00.000Z'),
            ticketPrice: '55.00',
            seatsAvailable: 90,
          },
          {
            eventCode: 'EVT-THT-03',
            name: 'Brecht Stage Play',
            venue: 'Schauspielhaus Zurich',
            category: 'theatre',
            dateTime: new Date('2027-07-05T19:30:00.000Z'),
            ticketPrice: '65.00',
            seatsAvailable: 60,
          },
        ],
      });
    });

    it('GET /api/events excludes past events and sorts chronologically ASC', async () => {
      const response = await request(app)
        .get('/api/events')
        .set('Authorization', `Bearer ${userActor.token}`);

      expect(response.status).toBe(200);
      expect(response.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'EVT-CON-01',
        'EVT-THT-03',
        'EVT-CONF-02',
      ]);
    });

    it('GET /api/events/search filters by name, venue, category, date range, and price range', async () => {
      const byName = await request(app)
        .get('/api/events/search?name=synth')
        .set('Authorization', `Bearer ${userActor.token}`);
      expect(byName.status).toBe(200);
      expect(byName.body.events).toHaveLength(1);
      expect(byName.body.events[0].eventCode).toBe('EVT-CON-01');

      const byVenue = await request(app)
        .get('/api/events/search?venue=zurich')
        .set('Authorization', `Bearer ${userActor.token}`);
      expect(byVenue.status).toBe(200);
      expect(byVenue.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'EVT-THT-03',
        'EVT-CONF-02',
      ]);

      const byCategory = await request(app)
        .get('/api/events/search?category=CONCERT')
        .set('Authorization', `Bearer ${userActor.token}`);
      expect(byCategory.status).toBe(200);
      expect(byCategory.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'EVT-CON-01',
      ]);

      const byDateAndPrice = await request(app)
        .get(
          '/api/events/search?startDate=2027-06-01T00:00:00.000Z&endDate=2027-08-01T00:00:00.000Z&minPrice=60&maxPrice=100'
        )
        .set('Authorization', `Bearer ${userActor.token}`);
      expect(byDateAndPrice.status).toBe(200);
      expect(byDateAndPrice.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
        'EVT-THT-03',
      ]);
    });

    it('GET /api/events/search rejects inverted date or price bounds with 400', async () => {
      const badDates = await request(app)
        .get(
          '/api/events/search?startDate=2027-10-01T00:00:00.000Z&endDate=2027-05-01T00:00:00.000Z'
        )
        .set('Authorization', `Bearer ${userActor.token}`);
      expect(badDates.status).toBe(400);

      const badPrices = await request(app)
        .get('/api/events/search?minPrice=200&maxPrice=50')
        .set('Authorization', `Bearer ${userActor.token}`);
      expect(badPrices.status).toBe(400);
    });
  });

  describe('PUT /api/events/:id & DELETE /api/events/:id', () => {
    it('allows self-update with unchanged eventCode and rejects colliding eventCode with 409', async () => {
      const evt1 = await prisma.event.create({
        data: {
          eventCode: 'EVT-A',
          name: 'Alpha Event',
          venue: 'Hall 1',
          category: 'concert',
          dateTime: new Date('2027-06-01T18:00:00.000Z'),
          ticketPrice: '50.00',
          seatsAvailable: 100,
        },
      });
      await prisma.event.create({
        data: {
          eventCode: 'EVT-B',
          name: 'Beta Event',
          venue: 'Hall 2',
          category: 'sports',
          dateTime: new Date('2027-06-02T18:00:00.000Z'),
          ticketPrice: '75.00',
          seatsAvailable: 100,
        },
      });

      const selfUpdate = await request(app)
        .put(`/api/events/${evt1.id}`)
        .set('Authorization', `Bearer ${adminActor.token}`)
        .send({
          eventCode: ' evt-a ',
          name: 'Alpha Updated',
          ticketPrice: '59.95',
        });
      expect(selfUpdate.status).toBe(200);
      expect(selfUpdate.body.event.name).toBe('Alpha Updated');
      expect(selfUpdate.body.event.ticketPrice).toBe('59.95');

      const collision = await request(app)
        .put(`/api/events/${evt1.id}`)
        .set('Authorization', `Bearer ${adminActor.token}`)
        .send({ eventCode: 'EVT-B' });
      expect(collision.status).toBe(409);
    });

    it('deletes an event that has existing bookings cleanly without 500 error', async () => {
      const event = await prisma.event.create({
        data: {
          eventCode: 'EVT-DEL-01',
          name: 'Booked Event To Delete',
          venue: 'Main Arena',
          category: 'sports',
          dateTime: new Date('2027-09-01T18:00:00.000Z'),
          ticketPrice: '40.00',
          seatsAvailable: 10,
        },
      });

      await prisma.booking.create({
        data: {
          userId: userActor.id,
          eventId: event.id,
          tickets: 2,
          totalPrice: '80.00',
          status: 'CONFIRMED',
        },
      });

      const delRes = await request(app)
        .delete(`/api/events/${event.id}`)
        .set('Authorization', `Bearer ${adminActor.token}`);

      expect(delRes.status).toBe(204);

      const remainingEvent = await prisma.event.findUnique({
        where: { id: event.id },
      });
      expect(remainingEvent).toBeNull();
    });
  });
});
