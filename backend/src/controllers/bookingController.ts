import type { Request, Response } from 'express';
import { UnauthorizedError } from '../errors/AppError.js';
import type { BookingService } from '../services/bookingService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getRouteParam } from '../utils/requestParams.js';
import { validateAddSeatsInput, validateBookTicketsInput } from '../validators/bookingValidator.js';

/**
 * HTTP handlers for booking, seat replenishment, and cancellation endpoints.
 */
export class BookingController {
  constructor(private readonly bookingService: BookingService) {}

  book = asyncHandler((req: Request, res: Response) => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }
    const eventId = getRouteParam(req.params.id, 'id');
    const { tickets } = validateBookTicketsInput(req.body);
    const result = this.bookingService.bookTickets(req.user.userId, eventId, tickets);
    res.status(201).json(result);
  });

  addSeats = asyncHandler((req: Request, res: Response) => {
    const eventId = getRouteParam(req.params.id, 'id');
    const { seats } = validateAddSeatsInput(req.body);
    const event = this.bookingService.addSeats(eventId, seats);
    res.status(200).json({ event });
  });

  listMine = asyncHandler((req: Request, res: Response) => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }
    const bookings = this.bookingService.listUserBookings(req.user.userId);
    res.status(200).json({ bookings });
  });

  cancel = asyncHandler((req: Request, res: Response) => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }
    const bookingId = getRouteParam(req.params.id, 'id');
    const result = this.bookingService.cancelBooking(req.user.userId, bookingId);
    res.status(200).json(result);
  });
}
