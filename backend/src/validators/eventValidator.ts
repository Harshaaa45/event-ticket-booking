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

const EVENT_FIELD_PARSERS = {
  eventCode: (value: unknown) => parseRequiredString(value, 'Event code'),
  name: (value: unknown) => parseRequiredString(value, 'Event name'),
  venue: (value: unknown) => parseRequiredString(value, 'Venue'),
  category: (value: unknown) => parseRequiredString(value, 'Category').toLowerCase(),
  dateTime: (value: unknown) => parseIsoDateTime(value, 'Event date and time'),
  ticketPrice: (value: unknown) => parseTicketPrice(value),
  seatsAvailable: (value: unknown) => parseSeatsCount(value)
} as const;

export function validateCreateEventInput(body: unknown): CreateEventInput {
  if (!body || typeof body !== 'object') {
    throw new ValidationError('Request body must be a JSON object');
  }

  const record = body as Record<string, unknown>;
  return {
    eventCode: EVENT_FIELD_PARSERS.eventCode(record.eventCode),
    name: EVENT_FIELD_PARSERS.name(record.name),
    venue: EVENT_FIELD_PARSERS.venue(record.venue),
    category: EVENT_FIELD_PARSERS.category(record.category),
    dateTime: EVENT_FIELD_PARSERS.dateTime(record.dateTime),
    ticketPrice: EVENT_FIELD_PARSERS.ticketPrice(record.ticketPrice),
    seatsAvailable: EVENT_FIELD_PARSERS.seatsAvailable(record.seatsAvailable)
  };
}

function applyValidatedField<K extends keyof CreateEventInput>(
  target: UpdateEventInput,
  key: K,
  raw: unknown
): void {
  if (raw !== undefined) {
    target[key] = EVENT_FIELD_PARSERS[key](raw) as CreateEventInput[K];
  }
}

export function validateUpdateEventInput(body: unknown): UpdateEventInput {
  if (!body || typeof body !== 'object') {
    throw new ValidationError('Request body must be a JSON object');
  }

  const record = body as Record<string, unknown>;
  const updates: UpdateEventInput = {};

  (Object.keys(EVENT_FIELD_PARSERS) as Array<keyof CreateEventInput>).forEach((field) => {
    applyValidatedField(updates, field, record[field]);
  });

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
