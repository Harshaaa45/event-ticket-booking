import { ValidationError } from '../errors/AppError.js';

export interface BookTicketsInput {
  tickets: number;
}

export interface AddSeatsInput {
  seats: number;
}

function parsePositiveWholeField(body: unknown, key: string, fieldName: string): number {
  if (!body || typeof body !== 'object') {
    throw new ValidationError('Request body must be a JSON object');
  }
  const value = (body as Record<string, unknown>)[key];
  if (typeof value !== 'number' || !Number.isInteger(value) || value < 1) {
    throw new ValidationError(`${fieldName} must be a whole number of at least 1`);
  }
  return value;
}

export function validateBookTicketsInput(body: unknown): BookTicketsInput {
  return {
    tickets: parsePositiveWholeField(body, 'tickets', 'Ticket count')
  };
}

export function validateAddSeatsInput(body: unknown): AddSeatsInput {
  return {
    seats: parsePositiveWholeField(body, 'seats', 'Seats count')
  };
}
