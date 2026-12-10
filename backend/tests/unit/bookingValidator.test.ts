import { describe, expect, it } from 'vitest';
import { validateAddSeatsInput, validateBookTicketsInput } from '../../src/validators/bookingValidator.js';

describe('Booking Validators', () => {
  it('accepts positive whole integer ticket counts', () => {
    expect(validateBookTicketsInput({ tickets: 1 })).toEqual({ tickets: 1 });
    expect(validateBookTicketsInput({ tickets: 5 })).toEqual({ tickets: 5 });
  });

  it('rejects zero, negative, fractional, non-numeric, and missing ticket counts', () => {
    for (const invalid of [0, -2, 1.5, '2', null, undefined, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => validateBookTicketsInput({ tickets: invalid })).toThrow(/whole number/i);
    }
  });

  it('accepts positive whole integer seat additions and rejects invalid seat counts', () => {
    expect(validateAddSeatsInput({ seats: 50 })).toEqual({ seats: 50 });
    for (const invalid of [0, -10, 2.5, '50', null]) {
      expect(() => validateAddSeatsInput({ seats: invalid })).toThrow(/whole number/i);
    }
  });
});
