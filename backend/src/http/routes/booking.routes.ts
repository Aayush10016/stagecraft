import { Router, RequestHandler } from 'express';
import { BookingController } from '../controllers/BookingController';
import { validateRequest } from '../middlewares/validateRequest';
import { bookingIdParamSchema } from '../validators/booking.validators';

export function createBookingRouter(
  bookingController: BookingController,
  authenticate: RequestHandler
): Router {
  const router = Router();

  router.use(authenticate);

  router.get('/me', bookingController.listMine);

  router.post(
    '/:id/cancel',
    validateRequest({ params: bookingIdParamSchema }),
    bookingController.cancel
  );

  return router;
}
