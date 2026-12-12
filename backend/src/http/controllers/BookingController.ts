import { Request, Response, NextFunction } from 'express';
import { UnauthorizedError } from '../../domain/errors/AppError';
import { BookingService } from '../../services/BookingService';
import { AuthenticatedRequest } from '../types/AuthenticatedRequest';

export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  book = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const authenticatedReq = req as AuthenticatedRequest;
      if (!authenticatedReq.user) {
        throw new UnauthorizedError('Authentication required', 'UNAUTHORIZED');
      }

      const eventId = String(req.params.id);
      const { tickets } = req.body as { tickets: number };
      const booking = await this.bookingService.bookTickets(
        authenticatedReq.user.id,
        eventId,
        tickets
      );

      res.status(201).json({ booking });
    } catch (error) {
      next(error);
    }
  };

  addSeats = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const eventId = String(req.params.id);
      const { seats } = req.body as { seats: number };
      const event = await this.bookingService.addSeats(eventId, seats);

      res.status(200).json({ event });
    } catch (error) {
      next(error);
    }
  };

  listMine = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const authenticatedReq = req as AuthenticatedRequest;
      if (!authenticatedReq.user) {
        throw new UnauthorizedError('Authentication required', 'UNAUTHORIZED');
      }

      const bookings = await this.bookingService.listMyBookings(
        authenticatedReq.user.id
      );

      res.status(200).json({ bookings });
    } catch (error) {
      next(error);
    }
  };

  cancel = async (
    req: Request,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const authenticatedReq = req as AuthenticatedRequest;
      if (!authenticatedReq.user) {
        throw new UnauthorizedError('Authentication required', 'UNAUTHORIZED');
      }

      const bookingId = String(req.params.id);
      const booking = await this.bookingService.cancelBooking(
        authenticatedReq.user.id,
        bookingId
      );

      res.status(200).json({ booking });
    } catch (error) {
      next(error);
    }
  };
}
