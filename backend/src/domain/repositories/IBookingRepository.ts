import { Booking, BookingWithEvent } from '../entities/Booking';

export type BookTicketsOutcome =
  | { kind: 'BOOKED'; booking: Booking }
  | { kind: 'EVENT_NOT_FOUND' }
  | { kind: 'EVENT_ALREADY_STARTED' }
  | { kind: 'INSUFFICIENT_SEATS'; seatsAvailable: number };

export type CancelBookingOutcome =
  | { kind: 'CANCELLED'; booking: Booking }
  | { kind: 'BOOKING_NOT_FOUND' }
  | { kind: 'FORBIDDEN' }
  | { kind: 'ALREADY_CANCELLED' }
  | { kind: 'EVENT_ALREADY_STARTED' };

export interface IBookingRepository {
  bookTicketsAtomically(params: {
    userId: string;
    eventId: string;
    tickets: number;
    referenceNow: Date;
  }): Promise<BookTicketsOutcome>;

  findByUserId(userId: string): Promise<BookingWithEvent[]>;

  cancelBookingAtomically(params: {
    bookingId: string;
    userId: string;
    referenceNow: Date;
  }): Promise<CancelBookingOutcome>;
}
