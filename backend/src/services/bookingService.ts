import crypto from 'node:crypto';
import type { BookingRepository } from '../repositories/bookingRepository.js';
import type { BookingRecord, BookingWithEvent, EventRecord } from '../types/domain.js';

/**
 * Orchestrates ticket bookings, seat additions, user booking retrieval, and cancellations.
 */
export class BookingService {
  constructor(private readonly bookingRepository: BookingRepository) {}

  bookTickets(
    userId: string,
    eventId: string,
    tickets: number
  ): { booking: BookingRecord; event: EventRecord } {
    return this.bookingRepository.bookTicketsAtomic({
      bookingId: crypto.randomUUID(),
      userId,
      eventId,
      tickets,
      nowIso: new Date().toISOString()
    });
  }

  addSeats(eventId: string, seats: number): EventRecord {
    return this.bookingRepository.addSeatsAtomic(eventId, seats, new Date().toISOString());
  }

  listUserBookings(userId: string): BookingWithEvent[] {
    return this.bookingRepository.findByUserId(userId);
  }

  cancelBooking(
    userId: string,
    bookingId: string
  ): { booking: BookingRecord; event: EventRecord } {
    return this.bookingRepository.cancelBookingAtomic({
      bookingId,
      userId,
      nowIso: new Date().toISOString()
    });
  }
}
