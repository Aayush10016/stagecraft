import { z } from 'zod';

export const bookingIdParamSchema = z.object({
  id: z.string().uuid('Booking ID must be a valid UUID'),
});

export const bookTicketsBodySchema = z.object({
  tickets: z
    .number({
      required_error: 'tickets is required',
      invalid_type_error: 'tickets must be a whole integer',
    })
    .int('tickets must be a whole integer')
    .min(1, 'tickets must be at least 1'),
});

export const addSeatsBodySchema = z.object({
  seats: z
    .number({
      required_error: 'seats is required',
      invalid_type_error: 'seats must be a whole integer',
    })
    .int('seats must be a whole integer')
    .min(1, 'seats must be at least 1'),
});
