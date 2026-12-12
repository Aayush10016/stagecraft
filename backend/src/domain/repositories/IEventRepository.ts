import {
  CreateEventInput,
  Event,
  EventSearchCriteria,
  UpdateEventInput,
} from '../entities/Event';

export interface IEventRepository {
  create(input: CreateEventInput): Promise<Event>;
  findById(id: string): Promise<Event | null>;
  findByEventCode(normalizedEventCode: string): Promise<Event | null>;
  findUpcoming(referenceNow: Date): Promise<Event[]>;
  searchUpcoming(criteria: EventSearchCriteria, referenceNow: Date): Promise<Event[]>;
  update(id: string, input: UpdateEventInput): Promise<Event>;
  delete(id: string): Promise<void>;
  addSeats(id: string, seatsToAdd: number): Promise<Event | null>;
}
