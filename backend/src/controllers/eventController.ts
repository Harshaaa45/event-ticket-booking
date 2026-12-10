import type { Request, Response } from 'express';
import type { EventService } from '../services/eventService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { getRouteParam } from '../utils/requestParams.js';
import {
  validateCreateEventInput,
  validateEventSearchQuery,
  validateUpdateEventInput
} from '../validators/eventValidator.js';

/**
 * HTTP handlers for protected event endpoints.
 */
export class EventController {
  constructor(private readonly eventService: EventService) {}

  create = asyncHandler((req: Request, res: Response) => {
    const input = validateCreateEventInput(req.body);
    const event = this.eventService.createEvent(input);
    res.status(201).json({ event });
  });

  list = asyncHandler((req: Request, res: Response) => {
    const includePast = req.query.includePast === 'true';
    const events = this.eventService.listUpcomingEvents(includePast);
    res.status(200).json({ events });
  });

  search = asyncHandler((req: Request, res: Response) => {
    const filters = validateEventSearchQuery(req.query as Record<string, unknown>);
    const events = this.eventService.searchEvents(filters);
    res.status(200).json({ events });
  });

  update = asyncHandler((req: Request, res: Response) => {
    const id = getRouteParam(req.params.id, 'id');
    const updates = validateUpdateEventInput(req.body);
    const event = this.eventService.updateEvent(id, updates);
    res.status(200).json({ event });
  });

  remove = asyncHandler((req: Request, res: Response) => {
    const id = getRouteParam(req.params.id, 'id');
    this.eventService.deleteEvent(id);
    res.status(200).json({
      message: 'Event deleted successfully',
      id
    });
  });
}
