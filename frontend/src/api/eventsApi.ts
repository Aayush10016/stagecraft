import { apiRequest } from './client';
import { EventItem, EventSearchParams } from '../types/api';

export interface EventMutationPayload {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number | string;
  seatsAvailable: number;
}

export const eventsApi = {
  listUpcoming(): Promise<{ events: EventItem[] }> {
    return apiRequest<{ events: EventItem[] }>('/api/events');
  },

  searchUpcoming(params: EventSearchParams): Promise<{ events: EventItem[] }> {
    const query = new URLSearchParams();
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value.trim() !== '') {
        query.set(key, value.trim());
      }
    }
    const qs = query.toString();
    return apiRequest<{ events: EventItem[] }>(
      qs ? `/api/events/search?${qs}` : '/api/events/search'
    );
  },

  createEvent(payload: EventMutationPayload): Promise<{ event: EventItem }> {
    return apiRequest<{ event: EventItem }>('/api/events', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  updateEvent(
    eventId: string,
    payload: Partial<EventMutationPayload>
  ): Promise<{ event: EventItem }> {
    return apiRequest<{ event: EventItem }>(`/api/events/${eventId}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },

  deleteEvent(eventId: string): Promise<void> {
    return apiRequest<void>(`/api/events/${eventId}`, {
      method: 'DELETE',
    });
  },

  addSeats(eventId: string, seats: number): Promise<{ event: EventItem }> {
    return apiRequest<{ event: EventItem }>(`/api/events/${eventId}/add-seats`, {
      method: 'POST',
      body: JSON.stringify({ seats }),
    });
  },
};
