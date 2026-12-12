import {
  Booking as PrismaBooking,
  BookingStatus as PrismaBookingStatus,
  Prisma,
  PrismaClient,
} from '@prisma/client';
import { Booking, BookingWithEvent } from '../../domain/entities/Booking';
import {
  BookTicketsOutcome,
  CancelBookingOutcome,
  IBookingRepository,
} from '../../domain/repositories/IBookingRepository';
import { multiplyMoney } from '../../domain/utils/money';

function mapPrismaBooking(row: PrismaBooking): Booking {
  return {
    id: row.id,
    userId: row.userId,
    eventId: row.eventId,
    tickets: row.tickets,
    totalPrice: row.totalPrice.toFixed(2),
    bookedAt: row.bookedAt,
    status: row.status,
  };
}

export class PrismaBookingRepository implements IBookingRepository {
  constructor(private readonly prisma: PrismaClient) {}

  async bookTicketsAtomically(params: {
    userId: string;
    eventId: string;
    tickets: number;
    referenceNow: Date;
  }): Promise<BookTicketsOutcome> {
    return this.prisma.$transaction(async (tx) => {
      // Atomic conditional update acquires row lock on the event row so concurrent
      // requests competing for the final tickets serialize and can never oversell.
      const lockedEvents = await tx.$queryRaw<
        Array<{ id: string; ticket_price: Prisma.Decimal }>
      >`
        UPDATE events
        SET seats_available = seats_available - ${params.tickets},
            updated_at = NOW()
        WHERE id = ${params.eventId}::uuid
          AND seats_available >= ${params.tickets}
          AND date_time > ${params.referenceNow}
        RETURNING id, ticket_price
      `;

      const updatedEvent = lockedEvents[0];
      if (!updatedEvent) {
        const existingEvent = await tx.event.findUnique({
          where: { id: params.eventId },
          select: { dateTime: true, seatsAvailable: true },
        });

        if (!existingEvent) {
          return { kind: 'EVENT_NOT_FOUND' };
        }
        if (existingEvent.dateTime <= params.referenceNow) {
          return { kind: 'EVENT_ALREADY_STARTED' };
        }
        return {
          kind: 'INSUFFICIENT_SEATS',
          seatsAvailable: existingEvent.seatsAvailable,
        };
      }

      const unitPrice = new Prisma.Decimal(updatedEvent.ticket_price).toFixed(2);
      const totalPrice = multiplyMoney(unitPrice, params.tickets);

      const createdBooking = await tx.booking.create({
        data: {
          userId: params.userId,
          eventId: params.eventId,
          tickets: params.tickets,
          totalPrice: new Prisma.Decimal(totalPrice),
          status: 'CONFIRMED',
        },
      });

      return {
        kind: 'BOOKED',
        booking: mapPrismaBooking(createdBooking),
      };
    });
  }

  async findByUserId(userId: string): Promise<BookingWithEvent[]> {
    const rows = await this.prisma.booking.findMany({
      where: { userId },
      include: {
        event: {
          select: {
            id: true,
            eventCode: true,
            name: true,
            venue: true,
            category: true,
            dateTime: true,
            ticketPrice: true,
          },
        },
      },
      orderBy: { bookedAt: 'desc' },
    });

    return rows.map((row) => ({
      ...mapPrismaBooking(row),
      event: {
        id: row.event.id,
        eventCode: row.event.eventCode,
        name: row.event.name,
        venue: row.event.venue,
        category: row.event.category,
        dateTime: row.event.dateTime,
        ticketPrice: row.event.ticketPrice.toFixed(2),
      },
    }));
  }

  async cancelBookingAtomically(params: {
    bookingId: string;
    userId: string;
    referenceNow: Date;
  }): Promise<CancelBookingOutcome> {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.booking.findUnique({
        where: { id: params.bookingId },
        include: {
          event: {
            select: { dateTime: true },
          },
        },
      });

      if (!existing) {
        return { kind: 'BOOKING_NOT_FOUND' };
      }
      if (existing.userId !== params.userId) {
        return { kind: 'FORBIDDEN' };
      }
      if (existing.event.dateTime <= params.referenceNow) {
        return { kind: 'EVENT_ALREADY_STARTED' };
      }
      if (existing.status === 'CANCELLED') {
        return { kind: 'ALREADY_CANCELLED' };
      }

      const flippedRows = await tx.$queryRaw<
        Array<{
          id: string;
          user_id: string;
          event_id: string;
          tickets: number;
          total_price: Prisma.Decimal;
          booked_at: Date;
          status: PrismaBookingStatus;
        }>
      >`
        UPDATE bookings
        SET status = 'CANCELLED'::"BookingStatus"
        WHERE id = ${params.bookingId}::uuid
          AND user_id = ${params.userId}::uuid
          AND status = 'CONFIRMED'::"BookingStatus"
        RETURNING id, user_id, event_id, tickets, total_price, booked_at, status
      `;

      const cancelledRow = flippedRows[0];
      if (!cancelledRow) {
        return { kind: 'ALREADY_CANCELLED' };
      }

      await tx.event.update({
        where: { id: cancelledRow.event_id },
        data: {
          seatsAvailable: {
            increment: cancelledRow.tickets,
          },
        },
      });

      return {
        kind: 'CANCELLED',
        booking: {
          id: cancelledRow.id,
          userId: cancelledRow.user_id,
          eventId: cancelledRow.event_id,
          tickets: cancelledRow.tickets,
          totalPrice: new Prisma.Decimal(cancelledRow.total_price).toFixed(2),
          bookedAt: cancelledRow.booked_at,
          status: cancelledRow.status,
        },
      };
    });
  }
}
