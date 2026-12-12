import { describe, it, expect, beforeEach } from 'vitest';
import { EventService } from '../../src/services/EventService';
import { IEventRepository } from '../../src/domain/repositories/IEventRepository';
import {
  CreateEventInput,
  Event,
  EventSearchCriteria,
  UpdateEventInput,
} from '../../src/domain/entities/Event';
import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from '../../src/domain/errors/AppError';
import { compareMoney } from '../../src/domain/utils/money';

class InMemoryEventRepository implements IEventRepository {
  private events: Event[] = [];
  private counter = 1;

  async create(input: CreateEventInput): Promise<Event> {
    const now = new Date('2026-06-01T00:00:00.000Z');
    const event: Event = {
      id: `evt-${this.counter++}`,
      eventCode: input.eventCode,
      name: input.name,
      venue: input.venue,
      category: input.category,
      dateTime: input.dateTime,
      ticketPrice: input.ticketPrice,
      seatsAvailable: input.seatsAvailable,
      createdAt: now,
      updatedAt: now,
    };
    this.events.push(event);
    return event;
  }

  async findById(id: string): Promise<Event | null> {
    return this.events.find((event) => event.id === id) ?? null;
  }

  async findByEventCode(normalizedEventCode: string): Promise<Event | null> {
    return (
      this.events.find((event) => event.eventCode === normalizedEventCode) ?? null
    );
  }

  async findUpcoming(referenceNow: Date): Promise<Event[]> {
    return this.events
      .filter((event) => event.dateTime.getTime() > referenceNow.getTime())
      .sort((a, b) => a.dateTime.getTime() - b.dateTime.getTime());
  }

  async searchUpcoming(
    criteria: EventSearchCriteria,
    referenceNow: Date
  ): Promise<Event[]> {
    return (await this.findUpcoming(referenceNow)).filter((event) => {
      if (
        criteria.name &&
        !event.name.toLowerCase().includes(criteria.name.toLowerCase())
      ) {
        return false;
      }
      if (
        criteria.venue &&
        !event.venue.toLowerCase().includes(criteria.venue.toLowerCase())
      ) {
        return false;
      }
      if (
        criteria.category &&
        event.category.toLowerCase() !== criteria.category.toLowerCase()
      ) {
        return false;
      }
      if (
        criteria.startDate &&
        event.dateTime.getTime() < criteria.startDate.getTime()
      ) {
        return false;
      }
      if (
        criteria.endDate &&
        event.dateTime.getTime() > criteria.endDate.getTime()
      ) {
        return false;
      }
      if (
        criteria.minPrice !== undefined &&
        compareMoney(event.ticketPrice, criteria.minPrice) < 0
      ) {
        return false;
      }
      if (
        criteria.maxPrice !== undefined &&
        compareMoney(event.ticketPrice, criteria.maxPrice) > 0
      ) {
        return false;
      }
      return true;
    });
  }

  async update(id: string, input: UpdateEventInput): Promise<Event> {
    const index = this.events.findIndex((event) => event.id === id);
    if (index === -1) {
      throw new NotFoundError('Event not found');
    }
    const existing = this.events[index]!;
    const updated: Event = {
      ...existing,
      ...input,
      updatedAt: new Date('2026-06-02T00:00:00.000Z'),
    };
    this.events[index] = updated;
    return updated;
  }

  async delete(id: string): Promise<void> {
    this.events = this.events.filter((event) => event.id !== id);
  }

  async addSeats(id: string, seatsToAdd: number): Promise<Event | null> {
    const event = await this.findById(id);
    if (!event) return null;
    event.seatsAvailable += seatsToAdd;
    return event;
  }
}

describe('EventService (Unit)', () => {
  let repository: InMemoryEventRepository;
  let eventService: EventService;
  const fixedNow = new Date('2026-12-01T12:00:00.000Z');

  beforeEach(() => {
    repository = new InMemoryEventRepository();
    eventService = new EventService(repository, () => fixedNow);
  });

  it('normalizes eventCode, category, and ticketPrice on create', async () => {
    const created = await eventService.createEvent({
      eventCode: '  evt-con-101  ',
      name: '  Berlin Philharmonic Live  ',
      venue: '  Philharmonie Hall  ',
      category: '  CONCERT ',
      dateTime: new Date('2027-03-15T19:30:00.000Z'),
      ticketPrice: '85.5',
      seatsAvailable: 120,
    });

    expect(created.eventCode).toBe('EVT-CON-101');
    expect(created.name).toBe('Berlin Philharmonic Live');
    expect(created.venue).toBe('Philharmonie Hall');
    expect(created.category).toBe('concert');
    expect(created.ticketPrice).toBe('85.50');
  });

  it('rejects duplicate eventCode regardless of casing or whitespace', async () => {
    await eventService.createEvent({
      eventCode: 'EVT-CON-101',
      name: 'First Event',
      venue: 'Hall A',
      category: 'concert',
      dateTime: new Date('2027-03-15T19:30:00.000Z'),
      ticketPrice: 50,
      seatsAvailable: 50,
    });

    await expect(
      eventService.createEvent({
        eventCode: ' evt-con-101 ',
        name: 'Duplicate Event',
        venue: 'Hall B',
        category: 'concert',
        dateTime: new Date('2027-04-15T19:30:00.000Z'),
        ticketPrice: 60,
        seatsAvailable: 50,
      })
    ).rejects.toThrow(ConflictError);
  });

  it('lists only upcoming events sorted chronologically by dateTime ASC', async () => {
    await eventService.createEvent({
      eventCode: 'EVT-PAST',
      name: 'Past Show',
      venue: 'Old Hall',
      category: 'theatre',
      dateTime: new Date('2026-11-30T20:00:00.000Z'),
      ticketPrice: 30,
      seatsAvailable: 10,
    });
    await eventService.createEvent({
      eventCode: 'EVT-LATER',
      name: 'Later Show',
      venue: 'Hall B',
      category: 'conference',
      dateTime: new Date('2027-05-01T10:00:00.000Z'),
      ticketPrice: 120,
      seatsAvailable: 200,
    });
    await eventService.createEvent({
      eventCode: 'EVT-SOONER',
      name: 'Sooner Show',
      venue: 'Hall A',
      category: 'sports',
      dateTime: new Date('2027-01-10T18:00:00.000Z'),
      ticketPrice: 45,
      seatsAvailable: 80,
    });

    const upcoming = await eventService.listUpcomingEvents();
    expect(upcoming.map((event) => event.eventCode)).toEqual([
      'EVT-SOONER',
      'EVT-LATER',
    ]);
  });

  it('rejects inverted date or price bounds during search', async () => {
    await expect(
      eventService.searchUpcomingEvents({
        startDate: new Date('2027-06-10T00:00:00.000Z'),
        endDate: new Date('2027-06-01T00:00:00.000Z'),
      })
    ).rejects.toThrow(ValidationError);

    await expect(
      eventService.searchUpcomingEvents({
        minPrice: '100.00',
        maxPrice: '50.00',
      })
    ).rejects.toThrow(ValidationError);
  });

  it('allows self-update with unchanged eventCode and blocks stealing another eventCode', async () => {
    const first = await eventService.createEvent({
      eventCode: 'EVT-001',
      name: 'First',
      venue: 'Venue 1',
      category: 'concert',
      dateTime: new Date('2027-03-01T18:00:00.000Z'),
      ticketPrice: 40,
      seatsAvailable: 100,
    });
    await eventService.createEvent({
      eventCode: 'EVT-002',
      name: 'Second',
      venue: 'Venue 2',
      category: 'sports',
      dateTime: new Date('2027-03-02T18:00:00.000Z'),
      ticketPrice: 60,
      seatsAvailable: 100,
    });

    const selfUpdated = await eventService.updateEvent(first.id, {
      eventCode: ' evt-001 ',
      name: 'First Updated',
    });
    expect(selfUpdated.name).toBe('First Updated');
    expect(selfUpdated.eventCode).toBe('EVT-001');

    await expect(
      eventService.updateEvent(first.id, { eventCode: 'EVT-002' })
    ).rejects.toThrow(ConflictError);
  });

  it('throws NotFoundError when updating or deleting a non-existent event', async () => {
    await expect(
      eventService.updateEvent('missing-id', { name: 'Nope' })
    ).rejects.toThrow(NotFoundError);

    await expect(eventService.deleteEvent('missing-id')).rejects.toThrow(
      NotFoundError
    );
  });
});
