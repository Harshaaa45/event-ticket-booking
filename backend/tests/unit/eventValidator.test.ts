import { describe, expect, it } from 'vitest';
import {
  validateCreateEventInput,
  validateEventSearchQuery,
  validateUpdateEventInput
} from '../../src/validators/eventValidator.js';

describe('Event Validators', () => {
  const futureIso = new Date(Date.now() + 7 * 86_400_000).toISOString();

  it('validates and normalizes valid create event input', () => {
    const validated = validateCreateEventInput({
      eventCode: '  EVT-101  ',
      name: '  Indie Rock Night ',
      venue: ' Blue Note Arena ',
      category: ' Concert ',
      dateTime: futureIso,
      ticketPrice: 49.995,
      seatsAvailable: 120
    });

    expect(validated).toEqual({
      eventCode: 'EVT-101',
      name: 'Indie Rock Night',
      venue: 'Blue Note Arena',
      category: 'concert',
      dateTime: new Date(futureIso).toISOString(),
      ticketPrice: 50,
      seatsAvailable: 120
    });
  });

  it('rejects negative prices, fractional seats, and invalid dates', () => {
    expect(() =>
      validateCreateEventInput({
        eventCode: 'EVT-1',
        name: 'Show',
        venue: 'Hall',
        category: 'concert',
        dateTime: futureIso,
        ticketPrice: -5,
        seatsAvailable: 10
      })
    ).toThrow(/price/i);

    expect(() =>
      validateCreateEventInput({
        eventCode: 'EVT-1',
        name: 'Show',
        venue: 'Hall',
        category: 'concert',
        dateTime: futureIso,
        ticketPrice: 25,
        seatsAvailable: 10.5
      })
    ).toThrow(/seats/i);

    expect(() =>
      validateCreateEventInput({
        eventCode: 'EVT-1',
        name: 'Show',
        venue: 'Hall',
        category: 'concert',
        dateTime: 'not-a-date',
        ticketPrice: 25,
        seatsAvailable: 10
      })
    ).toThrow(/date/i);
  });

  it('rejects empty update payloads and validates partial updates', () => {
    expect(() => validateUpdateEventInput({})).toThrow(/at least one/i);
    expect(validateUpdateEventInput({ ticketPrice: 75, venue: ' Main Hall ' })).toEqual({
      ticketPrice: 75,
      venue: 'Main Hall'
    });
  });

  it('rejects inconsistent search price and date ranges', () => {
    expect(() => validateEventSearchQuery({ minPrice: '100', maxPrice: '50' })).toThrow(/minPrice/i);
    expect(() =>
      validateEventSearchQuery({
        startDate: '2027-05-10T00:00:00Z',
        endDate: '2027-05-01T00:00:00Z'
      })
    ).toThrow(/startDate/i);
  });
});
