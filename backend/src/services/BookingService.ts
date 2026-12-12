import { Booking, BookingWithEvent } from '../domain/entities/Booking';
import { Event } from '../domain/entities/Event';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError,
} from '../domain/errors/AppError';
import { IBookingRepository } from '../domain/repositories/IBookingRepository';
import { IEventRepository } from '../domain/repositories/IEventRepository';

export class BookingService {
  constructor(
    private readonly bookingRepository: IBookingRepository,
    private readonly eventRepository: IEventRepository,
    private readonly now: () => Date = () => new Date()
  ) {}

  async bookTickets(
    userId: string,
    eventId: string,
    tickets: number
  ): Promise<Booking> {
    if (!Number.isInteger(tickets) || tickets < 1) {
      throw new ValidationError(
        'tickets must be a whole integer of at least 1',
        [{ field: 'tickets', message: 'tickets must be an integer >= 1' }]
      );
    }

    const outcome = await this.bookingRepository.bookTicketsAtomically({
      userId,
      eventId,
      tickets,
      referenceNow: this.now(),
    });

    switch (outcome.kind) {
      case 'BOOKED':
        return outcome.booking;
      case 'EVENT_NOT_FOUND':
        throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
      case 'EVENT_ALREADY_STARTED':
        throw new ValidationError(
          'Cannot book tickets for an event that has already started',
          [],
          'EVENT_ALREADY_STARTED'
        );
      case 'INSUFFICIENT_SEATS':
        throw new ConflictError(
          `Insufficient seats available (${outcome.seatsAvailable} remaining)`,
          'INSUFFICIENT_SEATS'
        );
    }
  }

  async addSeats(eventId: string, seatsToAdd: number): Promise<Event> {
    if (!Number.isInteger(seatsToAdd) || seatsToAdd < 1) {
      throw new ValidationError(
        'seats must be a whole integer of at least 1',
        [{ field: 'seats', message: 'seats must be an integer >= 1' }]
      );
    }

    const updatedEvent = await this.eventRepository.addSeats(
      eventId,
      seatsToAdd
    );
    if (!updatedEvent) {
      throw new NotFoundError('Event not found', 'EVENT_NOT_FOUND');
    }

    return updatedEvent;
  }

  async listMyBookings(userId: string): Promise<BookingWithEvent[]> {
    return this.bookingRepository.findByUserId(userId);
  }

  async cancelBooking(userId: string, bookingId: string): Promise<Booking> {
    const outcome = await this.bookingRepository.cancelBookingAtomically({
      bookingId,
      userId,
      referenceNow: this.now(),
    });

    switch (outcome.kind) {
      case 'CANCELLED':
        return outcome.booking;
      case 'BOOKING_NOT_FOUND':
        throw new NotFoundError('Booking not found', 'BOOKING_NOT_FOUND');
      case 'FORBIDDEN':
        throw new ForbiddenError(
          'Only the user who created this booking may cancel it',
          'BOOKING_OWNER_REQUIRED'
        );
      case 'EVENT_ALREADY_STARTED':
        throw new ValidationError(
          'Cannot cancel a booking after the event has already started',
          [],
          'EVENT_ALREADY_STARTED'
        );
      case 'ALREADY_CANCELLED':
        throw new ConflictError(
          'This booking has already been cancelled',
          'BOOKING_ALREADY_CANCELLED'
        );
    }
  }
}
