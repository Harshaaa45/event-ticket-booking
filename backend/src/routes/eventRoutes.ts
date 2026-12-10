import { Router, type RequestHandler } from 'express';
import type { EventController } from '../controllers/eventController.js';
import { authorizeAdmin } from '../middleware/authorizeAdmin.js';

export function createEventRouter(
  controller: EventController,
  authenticate: RequestHandler
): Router {
  const router = Router();

  router.use(authenticate);

  router.get('/search', controller.search);
  router.get('/', controller.list);
  router.post('/', authorizeAdmin, controller.create);
  router.put('/:id', authorizeAdmin, controller.update);
  router.delete('/:id', authorizeAdmin, controller.remove);

  return router;
}
