import crypto from 'node:crypto';
import { ConflictError, NotFoundError } from '../errors/AppError.js';
import type { EventRepository } from '../repositories/eventRepository.js';
import type { EventRecord } from '../types/domain.js';
import type {
  CreateEventInput,
  EventSearchFilters,
  UpdateEventInput
} from '../validators/eventValidator.js';

/**
 * Business logic for event management, uniqueness invariants, and search queries.
 */
export class EventService {
  constructor(private readonly eventRepository: EventRepository) {}

  createEvent(input: CreateEventInput): EventRecord {
    const existing = this.eventRepository.findByEventCode(input.eventCode);
    if (existing) {
      throw new ConflictError(`Event code "${input.eventCode}" already exists`);
    }

    const now = new Date().toISOString();
    return this.eventRepository.create({
      id: crypto.randomUUID(),
      eventCode: input.eventCode,
      name: input.name,
      venue: input.venue,
      category: input.category,
      dateTime: input.dateTime,
      ticketPrice: input.ticketPrice,
      seatsAvailable: input.seatsAvailable,
      createdAt: now,
      updatedAt: now
    });
  }

  listUpcomingEvents(includePast = false): EventRecord[] {
    return this.eventRepository.listUpcoming(new Date().toISOString(), includePast);
  }

  searchEvents(filters: EventSearchFilters): EventRecord[] {
    return this.eventRepository.search(filters, new Date().toISOString());
  }

  updateEvent(id: string, updates: UpdateEventInput): EventRecord {
    const existing = this.eventRepository.findById(id);
    if (!existing) {
      throw new NotFoundError('Event not found');
    }

    if (updates.eventCode !== undefined) {
      const codeOwner = this.eventRepository.findByEventCode(updates.eventCode);
      if (codeOwner && codeOwner.id !== id) {
        throw new ConflictError(`Event code "${updates.eventCode}" already exists`);
      }
    }

    const updated = this.eventRepository.update(id, updates, new Date().toISOString());
    if (!updated) {
      throw new NotFoundError('Event not found');
    }
    return updated;
  }

  deleteEvent(id: string): void {
    const deleted = this.eventRepository.delete(id);
    if (!deleted) {
      throw new NotFoundError('Event not found');
    }
  }
}
