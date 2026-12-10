import { ValidationError } from '../errors/AppError.js';

export interface BookTicketsInput {
  tickets: number;
}

export interface AddSeatsInput {
  seats: number;
}

function parsePositiveWholeNumber(value: unknown, fieldName: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) {
    throw new ValidationError(`${fieldName} must be a whole number of at least 1`);
  }
  return value;
}

export function validateBookTicketsInput(body: unknown): BookTicketsInput {
  if (!body || typeof body !== 'object') {
    throw new ValidationError('Request body must be a JSON object');
  }
  const record = body as Record<string, unknown>;
  return {
    tickets: parsePositiveWholeNumber(record.tickets, 'Ticket count')
  };
}

export function validateAddSeatsInput(body: unknown): AddSeatsInput {
  if (!body || typeof body !== 'object') {
    throw new ValidationError('Request body must be a JSON object');
  }
  const record = body as Record<string, unknown>;
  return {
    seats: parsePositiveWholeNumber(record.seats, 'Seats count')
  };
}
