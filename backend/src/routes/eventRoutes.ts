import { Router, type RequestHandler } from 'express';
import type { BookingController } from '../controllers/bookingController.js';
import type { EventController } from '../controllers/eventController.js';
import { authorizeAdmin } from '../middleware/authorizeAdmin.js';

export function createEventRouter(
  eventController: EventController,
  bookingController: BookingController,
  authenticate: RequestHandler
): Router {
  const router = Router();

  router.use(authenticate);

  router.get('/search', eventController.search);
  router.get('/', eventController.list);
  router.post('/', authorizeAdmin, eventController.create);
  router.put('/:id', authorizeAdmin, eventController.update);
  router.delete('/:id', authorizeAdmin, eventController.remove);
  router.post('/:id/book', bookingController.book);
  router.post('/:id/add-seats', authorizeAdmin, bookingController.addSeats);

  return router;
}
