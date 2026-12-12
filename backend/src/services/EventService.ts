import { Event, EventSearchCriteria } from '../domain/entities/Event';
import {
  ConflictError,
  NotFoundError,
  ValidationError,
} from '../domain/errors/AppError';
import { IEventRepository } from '../domain/repositories/IEventRepository';
import { compareMoney, normalizeMoneyString } from '../domain/utils/money';
import { normalizeEventCode } from '../domain/utils/normalize';

export interface CreateEventRequest {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: Date;
  ticketPrice: string | number;
  seatsAvailable: number;
}

export interface UpdateEventRequest {
  eventCode?: string;
  name?: string;
  venue?: string;
  category?: string;
  dateTime?: Date;
  ticketPrice?: string | number;
  seatsAvailable?: number;
}

export interface SearchEventsRequest {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: Date;
  endDate?: Date;
  minPrice?: string | number;
  maxPrice?: string | number;
}

export class EventService {
  constructor(
    private readonly eventRepository: IEventRepository,
    private readonly now: () => Date = () => new Date()
  ) {}

  async createEvent(input: CreateEventRequest): Promise<Event> {
    const normalizedCode = normalizeEventCode(input.eventCode);
    const existing = await this.eventRepository.findByEventCode(normalizedCode);
    if (existing) {
      throw new ConflictError(
        `An event with code "${normalizedCode}" already exists`,
        'EVENT_CODE_EXISTS'
      );
    }

    return this.eventRepository.create({
      eventCode: normalizedCode,
      name: input.name.trim(),
      venue: input.venue.trim(),
      category: input.category.trim().toLowerCase(),
      dateTime: input.dateTime,
      ticketPrice: normalizeMoneyString(input.ticketPrice),
      seatsAvailable: input.seatsAvailable,
    });
  }

  async listUpcomingEvents(): Promise<Event[]> {
    return this.eventRepository.findUpcoming(this.now());
  }

  async searchUpcomingEvents(query: SearchEventsRequest): Promise<Event[]> {
    if (
      query.startDate &&
      query.endDate &&
      query.startDate.getTime() > query.endDate.getTime()
    ) {
      throw new ValidationError(
        'startDate cannot be later than endDate',
        [{ field: 'startDate', message: 'startDate must be <= endDate' }],
        'INVALID_DATE_RANGE'
      );
    }

    const normalizedMinPrice =
      query.minPrice !== undefined
        ? normalizeMoneyString(query.minPrice)
        : undefined;
    const normalizedMaxPrice =
      query.maxPrice !== undefined
        ? normalizeMoneyString(query.maxPrice)
        : undefined;

    if (
      normalizedMinPrice !== undefined &&
      normalizedMaxPrice !== undefined &&
      compareMoney(normalizedMinPrice, normalizedMaxPrice) > 0
    ) {
      throw new ValidationError(
        'minPrice cannot exceed maxPrice',
        [{ field: 'minPrice', message: 'minPrice must be <= maxPrice' }],
        'INVALID_PRICE_RANGE'
      );
    }

    const criteria: EventSearchCriteria = {
      name: query.name?.trim() || undefined,
      venue: query.venue?.trim() || undefined,
      category: query.category?.trim().toLowerCase() || undefined,
      startDate: query.startDate,
      endDate: query.endDate,
      minPrice: normalizedMinPrice,
      maxPrice: normalizedMaxPrice,
    };

    return this.eventRepository.searchUpcoming(criteria, this.now());
  }

  async updateEvent(id: string, input: UpdateEventRequest): Promise<Event> {
    const existing = await this.eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
    }

    let nextEventCode: string | undefined;
    if (input.eventCode !== undefined) {
      nextEventCode = normalizeEventCode(input.eventCode);
      if (nextEventCode !== existing.eventCode) {
        const collision =
          await this.eventRepository.findByEventCode(nextEventCode);
        if (collision && collision.id !== id) {
          throw new ConflictError(
            `An event with code "${nextEventCode}" already exists`,
            'EVENT_CODE_EXISTS'
          );
        }
      }
    }

    return this.eventRepository.update(id, {
      ...(nextEventCode !== undefined ? { eventCode: nextEventCode } : {}),
      ...(input.name !== undefined ? { name: input.name.trim() } : {}),
      ...(input.venue !== undefined ? { venue: input.venue.trim() } : {}),
      ...(input.category !== undefined
        ? { category: input.category.trim().toLowerCase() }
        : {}),
      ...(input.dateTime !== undefined ? { dateTime: input.dateTime } : {}),
      ...(input.ticketPrice !== undefined
        ? { ticketPrice: normalizeMoneyString(input.ticketPrice) }
        : {}),
      ...(input.seatsAvailable !== undefined
        ? { seatsAvailable: input.seatsAvailable }
        : {}),
    });
  }

  async deleteEvent(id: string): Promise<void> {
    const existing = await this.eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
    }

    await this.eventRepository.delete(id);
  }
}
