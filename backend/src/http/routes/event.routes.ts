import { Router, RequestHandler } from 'express';
import { BookingController } from '../controllers/BookingController';
import { EventController } from '../controllers/EventController';
import { requireAdmin } from '../middlewares/authMiddleware';
import { validateRequest } from '../middlewares/validateRequest';
import {
  addSeatsBodySchema,
  bookTicketsBodySchema,
} from '../validators/booking.validators';
import {
  createEventBodySchema,
  eventIdParamSchema,
  searchEventsQuerySchema,
  updateEventBodySchema,
} from '../validators/event.validators';

export function createEventRouter(
  eventController: EventController,
  bookingController: BookingController,
  authenticate: RequestHandler
): Router {
  const router = Router();

  router.use(authenticate);

  router.get('/', eventController.listUpcoming);
  router.get(
    '/search',
    validateRequest({ query: searchEventsQuerySchema }),
    eventController.search
  );

  router.post(
    '/',
    requireAdmin,
    validateRequest({ body: createEventBodySchema }),
    eventController.create
  );

  router.put(
    '/:id',
    requireAdmin,
    validateRequest({
      params: eventIdParamSchema,
      body: updateEventBodySchema,
    }),
    eventController.update
  );

  router.delete(
    '/:id',
    requireAdmin,
    validateRequest({ params: eventIdParamSchema }),
    eventController.remove
  );

  router.post(
    '/:id/book',
    validateRequest({
      params: eventIdParamSchema,
      body: bookTicketsBodySchema,
    }),
    bookingController.book
  );

  router.post(
    '/:id/add-seats',
    requireAdmin,
    validateRequest({
      params: eventIdParamSchema,
      body: addSeatsBodySchema,
    }),
    bookingController.addSeats
  );

  return router;
}
