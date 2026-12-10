import { ValidationError } from '../errors/AppError.js';

export interface CreateEventInput {
  eventCode: string;
  name: string;
  venue: string;
  category: string;
  dateTime: string;
  ticketPrice: number;
  seatsAvailable: number;
}

export type UpdateEventInput = Partial<CreateEventInput>;

export interface EventSearchFilters {
  name?: string;
  venue?: string;
  category?: string;
  startDate?: string;
  endDate?: string;
  minPrice?: number;
  maxPrice?: number;
  includePast?: boolean;
}

function parseRequiredString(value: unknown, fieldLabel: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new ValidationError(`${fieldLabel} must be a non-empty string`);
  }
  return value.trim();
}

function parseIsoDateTime(value: unknown, fieldLabel: string, endOfDayIfDateOnly = false): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new ValidationError(`${fieldLabel} must be a valid ISO date/time string`);
  }
  const raw = value.trim();
  const normalizedInput =
    endOfDayIfDateOnly && /^\d{4}-\d{2}-\d{2}$/.test(raw) ? `${raw}T23:59:59.999Z` : raw;
  const parsed = new Date(normalizedInput);
  if (Number.isNaN(parsed.getTime())) {
    throw new ValidationError(`${fieldLabel} must be a valid ISO date/time string`);
  }
  return parsed.toISOString();
}

function parseTicketPrice(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
    throw new ValidationError('Ticket price must be a non-negative number');
  }
  return Math.round(value * 100) / 100;
}

function parseSeatsCount(value: unknown): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 0) {
    throw new ValidationError('Seats available must be a whole number of 0 or more');
  }
  return value;
}

export function validateCreateEventInput(body: unknown): CreateEventInput {
  if (!body || typeof body !== 'object') {
    throw new ValidationError('Request body must be a JSON object');
  }

  const record = body as Record<string, unknown>;
  return {
    eventCode: parseRequiredString(record.eventCode, 'Event code'),
    name: parseRequiredString(record.name, 'Event name'),
    venue: parseRequiredString(record.venue, 'Venue'),
    category: parseRequiredString(record.category, 'Category').toLowerCase(),
    dateTime: parseIsoDateTime(record.dateTime, 'Event date and time'),
    ticketPrice: parseTicketPrice(record.ticketPrice),
    seatsAvailable: parseSeatsCount(record.seatsAvailable)
  };
}

export function validateUpdateEventInput(body: unknown): UpdateEventInput {
  if (!body || typeof body !== 'object') {
    throw new ValidationError('Request body must be a JSON object');
  }

  const record = body as Record<string, unknown>;
  const updates: UpdateEventInput = {};

  if (record.eventCode !== undefined) {
    updates.eventCode = parseRequiredString(record.eventCode, 'Event code');
  }
  if (record.name !== undefined) {
    updates.name = parseRequiredString(record.name, 'Event name');
  }
  if (record.venue !== undefined) {
    updates.venue = parseRequiredString(record.venue, 'Venue');
  }
  if (record.category !== undefined) {
    updates.category = parseRequiredString(record.category, 'Category').toLowerCase();
  }
  if (record.dateTime !== undefined) {
    updates.dateTime = parseIsoDateTime(record.dateTime, 'Event date and time');
  }
  if (record.ticketPrice !== undefined) {
    updates.ticketPrice = parseTicketPrice(record.ticketPrice);
  }
  if (record.seatsAvailable !== undefined) {
    updates.seatsAvailable = parseSeatsCount(record.seatsAvailable);
  }

  if (Object.keys(updates).length === 0) {
    throw new ValidationError('At least one field must be provided to update an event');
  }

  return updates;
}

function parseOptionalQueryPrice(raw: unknown, field: string): number | undefined {
  if (raw === undefined || raw === '') return undefined;
  const num = Number(raw);
  if (!Number.isFinite(num) || num < 0) {
    throw new ValidationError(`${field} must be a valid non-negative number`);
  }
  return num;
}

export function validateEventSearchQuery(query: Record<string, unknown>): EventSearchFilters {
  const filters: EventSearchFilters = {};

  if (typeof query.name === 'string' && query.name.trim()) {
    filters.name = query.name.trim();
  }
  if (typeof query.venue === 'string' && query.venue.trim()) {
    filters.venue = query.venue.trim();
  }
  if (typeof query.category === 'string' && query.category.trim()) {
    filters.category = query.category.trim().toLowerCase();
  }
  if (typeof query.startDate === 'string' && query.startDate.trim()) {
    filters.startDate = parseIsoDateTime(query.startDate, 'startDate');
  }
  if (typeof query.endDate === 'string' && query.endDate.trim()) {
    filters.endDate = parseIsoDateTime(query.endDate, 'endDate', true);
  }

  filters.minPrice = parseOptionalQueryPrice(query.minPrice, 'minPrice');
  filters.maxPrice = parseOptionalQueryPrice(query.maxPrice, 'maxPrice');

  if (
    filters.minPrice !== undefined &&
    filters.maxPrice !== undefined &&
    filters.minPrice > filters.maxPrice
  ) {
    throw new ValidationError('minPrice cannot be greater than maxPrice');
  }

  if (
    filters.startDate !== undefined &&
    filters.endDate !== undefined &&
    new Date(filters.startDate).getTime() > new Date(filters.endDate).getTime()
  ) {
    throw new ValidationError('startDate cannot be later than endDate');
  }

  if (query.includePast === 'true') {
    filters.includePast = true;
  }

  return filters;
}
