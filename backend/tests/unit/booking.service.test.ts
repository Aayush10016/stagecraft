import { describe, it, expect, beforeEach } from 'vitest';
import { BookingService } from '../../src/services/BookingService';
import {
  BookTicketsOutcome,
  CancelBookingOutcome,
  IBookingRepository,
} from '../../src/domain/repositories/IBookingRepository';
import { IEventRepository } from '../../src/domain/repositories/IEventRepository';
import { Booking, BookingWithEvent } from '../../src/domain/entities/Booking';
import {
  CreateEventInput,
  Event,
  EventSearchCriteria,
  UpdateEventInput,
} from '../../src/domain/entities/Event';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../../src/domain/errors/AppError';
import { multiplyMoney } from '../../src/domain/utils/money';

class FakeEventAndBookingStore
  implements IEventRepository, IBookingRepository
{
  public events: Event[] = [];
  public bookings: Booking[] = [];
  private counter = 1;

  async create(input: CreateEventInput): Promise<Event> {
    const now = new Date('2026-12-01T00:00:00.000Z');
    const event: Event = {
      id: `evt-${this.counter++}`,
      ...input,
      createdAt: now,
      updatedAt: now,
    };
    this.events.push(event);
    return event;
  }

  async findById(id: string): Promise<Event | null> {
    return this.events.find((e) => e.id === id) ?? null;
  }

  async findByEventCode(code: string): Promise<Event | null> {
    return this.events.find((e) => e.eventCode === code) ?? null;
  }

  async findUpcoming(referenceNow: Date): Promise<Event[]> {
    return this.events.filter((e) => e.dateTime > referenceNow);
  }

  async searchUpcoming(
    _criteria: EventSearchCriteria,
    referenceNow: Date
  ): Promise<Event[]> {
    return this.findUpcoming(referenceNow);
  }

  async update(id: string, input: UpdateEventInput): Promise<Event> {
    const event = this.events.find((e) => e.id === id)!;
    Object.assign(event, input);
    return event;
  }

  async delete(id: string): Promise<void> {
    this.events = this.events.filter((e) => e.id !== id);
  }

  async addSeats(id: string, seatsToAdd: number): Promise<Event | null> {
    const event = this.events.find((e) => e.id === id);
    if (!event) return null;
    event.seatsAvailable += seatsToAdd;
    return event;
  }

  async bookTicketsAtomically(params: {
    userId: string;
    eventId: string;
    tickets: number;
    referenceNow: Date;
  }): Promise<BookTicketsOutcome> {
    const event = this.events.find((e) => e.id === params.eventId);
    if (!event) return { kind: 'EVENT_NOT_FOUND' };
    if (event.dateTime <= params.referenceNow) {
      return { kind: 'EVENT_ALREADY_STARTED' };
    }
    if (event.seatsAvailable < params.tickets) {
      return {
        kind: 'INSUFFICIENT_SEATS',
        seatsAvailable: event.seatsAvailable,
      };
    }

    event.seatsAvailable -= params.tickets;
    const booking: Booking = {
      id: `bkg-${this.counter++}`,
      userId: params.userId,
      eventId: event.id,
      tickets: params.tickets,
      totalPrice: multiplyMoney(event.ticketPrice, params.tickets),
      bookedAt: new Date(params.referenceNow.getTime()),
      status: 'CONFIRMED',
    };
    this.bookings.push(booking);
    return { kind: 'BOOKED', booking };
  }

  async findByUserId(userId: string): Promise<BookingWithEvent[]> {
    return this.bookings
      .filter((b) => b.userId === userId)
      .sort((a, b) => b.bookedAt.getTime() - a.bookedAt.getTime())
      .map((b) => {
        const event = this.events.find((e) => e.id === b.eventId)!;
        return {
          ...b,
          event: {
            id: event.id,
            eventCode: event.eventCode,
            name: event.name,
            venue: event.venue,
            category: event.category,
            dateTime: event.dateTime,
            ticketPrice: event.ticketPrice,
          },
        };
      });
  }

  async cancelBookingAtomically(params: {
    bookingId: string;
    userId: string;
    referenceNow: Date;
  }): Promise<CancelBookingOutcome> {
    const booking = this.bookings.find((b) => b.id === params.bookingId);
    if (!booking) return { kind: 'BOOKING_NOT_FOUND' };
    if (booking.userId !== params.userId) return { kind: 'FORBIDDEN' };

    const event = this.events.find((e) => e.id === booking.eventId)!;
    if (event.dateTime <= params.referenceNow) {
      return { kind: 'EVENT_ALREADY_STARTED' };
    }
    if (booking.status === 'CANCELLED') {
      return { kind: 'ALREADY_CANCELLED' };
    }

    booking.status = 'CANCELLED';
    event.seatsAvailable += booking.tickets;
    return { kind: 'CANCELLED', booking };
  }
}

describe('BookingService (Unit)', () => {
  let store: FakeEventAndBookingStore;
  let bookingService: BookingService;
  const fixedNow = new Date('2026-12-10T12:00:00.000Z');
  let upcomingEvent: Event;
  let pastEvent: Event;

  beforeEach(async () => {
    store = new FakeEventAndBookingStore();
    bookingService = new BookingService(store, store, () => fixedNow);

    upcomingEvent = await store.create({
      eventCode: 'EVT-UNIT-1',
      name: 'Upcoming Concert',
      venue: 'Main Hall',
      category: 'concert',
      dateTime: new Date('2027-02-01T19:00:00.000Z'),
      ticketPrice: '19.99',
      seatsAvailable: 5,
    });

    pastEvent = await store.create({
      eventCode: 'EVT-PAST-1',
      name: 'Started Event',
      venue: 'Old Hall',
      category: 'theatre',
      dateTime: new Date('2026-12-01T19:00:00.000Z'),
      ticketPrice: '25.00',
      seatsAvailable: 10,
    });
  });

  it('books tickets, decrements seats, and snapshots exact decimal totalPrice', async () => {
    const booking = await bookingService.bookTickets('user-1', upcomingEvent.id, 3);

    expect(booking.tickets).toBe(3);
    expect(booking.totalPrice).toBe('59.97');
    expect(booking.status).toBe('CONFIRMED');
    expect((await store.findById(upcomingEvent.id))?.seatsAvailable).toBe(2);
  });

  it('rejects insufficient seats with ConflictError and leaves seats unchanged', async () => {
    await expect(
      bookingService.bookTickets('user-1', upcomingEvent.id, 6)
    ).rejects.toThrow(ConflictError);

    expect((await store.findById(upcomingEvent.id))?.seatsAvailable).toBe(5);
  });

  it('rejects booking past or already-started events with ValidationError', async () => {
    await expect(
      bookingService.bookTickets('user-1', pastEvent.id, 1)
    ).rejects.toThrow(ValidationError);
  });

  it('rejects booking missing event with NotFoundError', async () => {
    await expect(
      bookingService.bookTickets('user-1', 'non-existent', 1)
    ).rejects.toThrow(NotFoundError);
  });

  it('cancels owner booking, restores seats, and blocks second cancel or non-owner cancel', async () => {
    const booking = await bookingService.bookTickets('user-1', upcomingEvent.id, 2);
    expect((await store.findById(upcomingEvent.id))?.seatsAvailable).toBe(3);

    await expect(
      bookingService.cancelBooking('other-user', booking.id)
    ).rejects.toThrow(ForbiddenError);

    const cancelled = await bookingService.cancelBooking('user-1', booking.id);
    expect(cancelled.status).toBe('CANCELLED');
    expect((await store.findById(upcomingEvent.id))?.seatsAvailable).toBe(5);

    await expect(
      bookingService.cancelBooking('user-1', booking.id)
    ).rejects.toThrow(ConflictError);
  });

  it('adds seats atomically and rejects missing event on addSeats', async () => {
    const updated = await bookingService.addSeats(upcomingEvent.id, 15);
    expect(updated.seatsAvailable).toBe(20);

    await expect(bookingService.addSeats('missing-id', 10)).rejects.toThrow(
      NotFoundError
    );
  });
});
