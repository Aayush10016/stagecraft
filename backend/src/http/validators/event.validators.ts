import { z } from 'zod';

const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;
const MONEY_INPUT_REGEX = /^\d+(?:\.\d{1,2})?$/;

function parseBoundaryDate(raw: string, bound: 'start' | 'end'): Date | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  const isoValue = DATE_ONLY_REGEX.test(trimmed)
    ? `${trimmed}${bound === 'start' ? 'T00:00:00.000Z' : 'T23:59:59.999Z'}`
    : trimmed;

  const parsed = new Date(isoValue);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

const ticketPriceSchema = z
  .union([z.number(), z.string()])
  .transform((value) => (typeof value === 'number' ? value.toString() : value.trim()))
  .refine((value) => MONEY_INPUT_REGEX.test(value), {
    message:
      'ticketPrice must be a non-negative number with at most 2 decimal places',
  });

const dateTimeSchema = z
  .string({ required_error: 'dateTime is required' })
  .trim()
  .refine((value) => !Number.isNaN(Date.parse(value)), {
    message: 'dateTime must be a valid ISO 8601 date-time string',
  })
  .transform((value) => new Date(value));

export const eventIdParamSchema = z.object({
  id: z.string().uuid('Event ID must be a valid UUID'),
});

export const createEventBodySchema = z.object({
  eventCode: z
    .string({ required_error: 'eventCode is required' })
    .trim()
    .min(2, 'eventCode must be at least 2 characters')
    .max(40, 'eventCode must be at most 40 characters'),
  name: z
    .string({ required_error: 'name is required' })
    .trim()
    .min(2, 'name must be at least 2 characters')
    .max(150, 'name must be at most 150 characters'),
  venue: z
    .string({ required_error: 'venue is required' })
    .trim()
    .min(2, 'venue must be at least 2 characters')
    .max(150, 'venue must be at most 150 characters'),
  category: z
    .string({ required_error: 'category is required' })
    .trim()
    .min(2, 'category must be at least 2 characters')
    .max(50, 'category must be at most 50 characters'),
  dateTime: dateTimeSchema,
  ticketPrice: ticketPriceSchema,
  seatsAvailable: z
    .number({ required_error: 'seatsAvailable is required' })
    .int('seatsAvailable must be a whole integer')
    .min(0, 'seatsAvailable cannot be negative'),
});

export const updateEventBodySchema = z
  .object({
    eventCode: z
      .string()
      .trim()
      .min(2, 'eventCode must be at least 2 characters')
      .max(40, 'eventCode must be at most 40 characters')
      .optional(),
    name: z
      .string()
      .trim()
      .min(2, 'name must be at least 2 characters')
      .max(150, 'name must be at most 150 characters')
      .optional(),
    venue: z
      .string()
      .trim()
      .min(2, 'venue must be at least 2 characters')
      .max(150, 'venue must be at most 150 characters')
      .optional(),
    category: z
      .string()
      .trim()
      .min(2, 'category must be at least 2 characters')
      .max(50, 'category must be at most 50 characters')
      .optional(),
    dateTime: dateTimeSchema.optional(),
    ticketPrice: ticketPriceSchema.optional(),
    seatsAvailable: z
      .number()
      .int('seatsAvailable must be a whole integer')
      .min(0, 'seatsAvailable cannot be negative')
      .optional(),
  })
  .refine((payload) => Object.keys(payload).length > 0, {
    message: 'At least one field must be provided for update',
  });

const optionalQueryMoney = (fieldName: string) =>
  z
    .string()
    .trim()
    .optional()
    .transform((value) => (value === '' ? undefined : value))
    .refine((value) => value === undefined || MONEY_INPUT_REGEX.test(value), {
      message: `${fieldName} must be a non-negative decimal with at most 2 decimal places`,
    });

const optionalQueryDate = (fieldName: string, bound: 'start' | 'end') =>
  z
    .string()
    .trim()
    .optional()
    .transform((value) => (value === '' ? undefined : value))
    .refine(
      (value) => value === undefined || parseBoundaryDate(value, bound) !== null,
      {
        message: `${fieldName} must be a valid ISO date or date-time`,
      }
    )
    .transform((value) =>
      value === undefined ? undefined : parseBoundaryDate(value, bound)!
    );

export const searchEventsQuerySchema = z.object({
  name: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value === '' ? undefined : value)),
  venue: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value === '' ? undefined : value)),
  category: z
    .string()
    .trim()
    .optional()
    .transform((value) => (value === '' ? undefined : value)),
  startDate: optionalQueryDate('startDate', 'start'),
  endDate: optionalQueryDate('endDate', 'end'),
  minPrice: optionalQueryMoney('minPrice'),
  maxPrice: optionalQueryMoney('maxPrice'),
});
