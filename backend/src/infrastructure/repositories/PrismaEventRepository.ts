import { Event as PrismaEvent, Prisma, PrismaClient } from '@prisma/client';
import {
  CreateEventInput,
  Event,
  EventSearchCriteria,
  UpdateEventInput,
} from '../../domain/entities/Event';
import { ConflictError, NotFoundError } from '../../domain/errors/AppError';
import { IEventRepository } from '../../domain/repositories/IEventRepository';

export function mapPrismaEvent(row: PrismaEvent): Event {
  return {
    id: row.id,
    eventCode: row.eventCode,
    name: row.name,
    venue: row.venue,
    category: row.category,
    dateTime: row.dateTime,
    ticketPrice: row.ticketPrice.toFixed(2),
    seatsAvailable: row.seatsAvailable,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

export class PrismaEventRepository implements IEventRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async create(input: CreateEventInput): Promise<Event> {
    try {
      const created = await this.prisma.event.create({
        data: {
          eventCode: input.eventCode,
          name: input.name,
          venue: input.venue,
          category: input.category,
          dateTime: input.dateTime,
          ticketPrice: new Prisma.Decimal(input.ticketPrice),
          seatsAvailable: input.seatsAvailable,
        },
      });
      return mapPrismaEvent(created);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new ConflictError(
          `An event with code "${input.eventCode}" already exists`,
          'EVENT_CODE_EXISTS'
        );
      }
      throw error;
    }
  }

  async findById(id: string): Promise<Event | null> {
    const row = await this.prisma.event.findUnique({ where: { id } });
    return row ? mapPrismaEvent(row) : null;
  }

  async findByEventCode(normalizedEventCode: string): Promise<Event | null> {
    const row = await this.prisma.event.findUnique({
      where: { eventCode: normalizedEventCode },
    });
    return row ? mapPrismaEvent(row) : null;
  }

  async findUpcoming(referenceNow: Date): Promise<Event[]> {
    const rows = await this.prisma.event.findMany({
      where: {
        dateTime: {
          gt: referenceNow,
        },
      },
      orderBy: {
        dateTime: 'asc',
      },
    });
    return rows.map(mapPrismaEvent);
  }

  async searchUpcoming(
    criteria: EventSearchCriteria,
    referenceNow: Date
  ): Promise<Event[]> {
    const dateTimeFilter: Prisma.DateTimeFilter = {
      gt: referenceNow,
    };
    if (criteria.startDate) {
      dateTimeFilter.gte = criteria.startDate;
    }
    if (criteria.endDate) {
      dateTimeFilter.lte = criteria.endDate;
    }

    const priceFilter: Prisma.DecimalFilter = {};
    if (criteria.minPrice !== undefined) {
      priceFilter.gte = new Prisma.Decimal(criteria.minPrice);
    }
    if (criteria.maxPrice !== undefined) {
      priceFilter.lte = new Prisma.Decimal(criteria.maxPrice);
    }

    const where: Prisma.EventWhereInput = {
      dateTime: dateTimeFilter,
      ...(criteria.name
        ? { name: { contains: criteria.name, mode: 'insensitive' } }
        : {}),
      ...(criteria.venue
        ? { venue: { contains: criteria.venue, mode: 'insensitive' } }
        : {}),
      ...(criteria.category
        ? { category: { equals: criteria.category, mode: 'insensitive' } }
        : {}),
      ...(criteria.minPrice !== undefined || criteria.maxPrice !== undefined
        ? { ticketPrice: priceFilter }
        : {}),
    };

    const rows = await this.prisma.event.findMany({
      where,
      orderBy: {
        dateTime: 'asc',
      },
    });
    return rows.map(mapPrismaEvent);
  }

  async update(id: string, input: UpdateEventInput): Promise<Event> {
    try {
      const updated = await this.prisma.event.update({
        where: { id },
        data: {
          ...(input.eventCode !== undefined ? { eventCode: input.eventCode } : {}),
          ...(input.name !== undefined ? { name: input.name } : {}),
          ...(input.venue !== undefined ? { venue: input.venue } : {}),
          ...(input.category !== undefined ? { category: input.category } : {}),
          ...(input.dateTime !== undefined ? { dateTime: input.dateTime } : {}),
          ...(input.ticketPrice !== undefined
            ? { ticketPrice: new Prisma.Decimal(input.ticketPrice) }
            : {}),
          ...(input.seatsAvailable !== undefined
            ? { seatsAvailable: input.seatsAvailable }
            : {}),
        },
      });
      return mapPrismaEvent(updated);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError) {
        if (error.code === 'P2002') {
          throw new ConflictError(
            'An event with this eventCode already exists',
            'EVENT_CODE_EXISTS'
          );
        }
        if (error.code === 'P2025') {
          throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
        }
      }
      throw error;
    }
  }

  async delete(id: string): Promise<void> {
    await this.prisma.$transaction(async (tx) => {
      await tx.booking.deleteMany({ where: { eventId: id } });
      await tx.event.delete({ where: { id } });
    });
  }

  async addSeats(id: string, seatsToAdd: number): Promise<Event | null> {
    try {
      const updated = await this.prisma.event.update({
        where: { id },
        data: {
          seatsAvailable: {
            increment: seatsToAdd,
          },
        },
      });
      return mapPrismaEvent(updated);
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2025'
      ) {
        return null;
      }
      throw error;
    }
  }
}
