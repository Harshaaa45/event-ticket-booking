import { ValidationError } from '../errors/AppError.js';

/**
 * Extracts a single non-empty string route parameter from Express request params.
 */
export function getRouteParam(value: string | string[] | undefined, name: string): string {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw new ValidationError(`Missing or invalid route parameter: ${name}`);
  }
  return value.trim();
}
