import { apiRequest } from './client';
import { BookingItem, BookingWithEvent } from '../types/api';

export const bookingsApi = {
  bookTickets(
    eventId: string,
    tickets: number
  ): Promise<{ booking: BookingItem }> {
    return apiRequest<{ booking: BookingItem }>(`/api/events/${eventId}/book`, {
      method: 'POST',
      body: JSON.stringify({ tickets }),
    });
  },

  listMyBookings(): Promise<{ bookings: BookingWithEvent[] }> {
    return apiRequest<{ bookings: BookingWithEvent[] }>('/api/bookings/me');
  },

  cancelBooking(bookingId: string): Promise<{ booking: BookingItem }> {
    return apiRequest<{ booking: BookingItem }>(
      `/api/bookings/${bookingId}/cancel`,
      {
        method: 'POST',
      }
    );
  },
};
