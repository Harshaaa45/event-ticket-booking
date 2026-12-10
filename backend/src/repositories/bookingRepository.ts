import type Database from 'better-sqlite3';
import {
  ConflictError,
  ForbiddenError,
  NotFoundError,
  ValidationError
} from '../errors/AppError.js';
import { mapEventRow } from './eventRepository.js';
import type {
  BookingRecord,
  BookingStatus,
  BookingWithEvent,
  EventRecord
} from '../types/domain.js';

interface BookingRow {
  id: string;
  user_id: string;
  event_id: string;
  tickets: number;
  total_price: number;
  booked_at: string;
  status: BookingStatus;
  cancelled_at: string | null;
}

interface BookingJoinedRow extends BookingRow {
  event_code: string;
  event_name: string;
  venue: string;
  category: string;
  event_date_time: string;
  ticket_price_at_event: number;
}

function mapBookingRow(row: BookingRow): BookingRecord {
  return {
    id: row.id,
    userId: row.user_id,
    eventId: row.event_id,
    tickets: row.tickets,
    totalPrice: row.total_price,
    bookedAt: row.booked_at,
    status: row.status,
    cancelledAt: row.cancelled_at
  };
}

function mapJoinedRow(row: BookingJoinedRow): BookingWithEvent {
  return {
    ...mapBookingRow(row),
    eventCode: row.event_code,
    eventName: row.event_name,
    venue: row.venue,
    category: row.category,
    eventDateTime: row.event_date_time,
    ticketPriceAtEvent: row.ticket_price_at_event
  };
}

/**
 * Transactional persistence gateway for bookings and atomic event seat updates.
 */
export class BookingRepository {
  constructor(private readonly db: Database.Database) {}

  findByUserId(userId: string): BookingWithEvent[] {
    const rows = this.db
      .prepare(
        `SELECT b.*,
                e.event_code AS event_code,
                e.name AS event_name,
                e.venue AS venue,
                e.category AS category,
                e.date_time AS event_date_time,
                e.ticket_price AS ticket_price_at_event
         FROM bookings b
         INNER JOIN events e ON e.id = b.event_id
         WHERE b.user_id = ?
         ORDER BY b.booked_at DESC`
      )
      .all(userId) as BookingJoinedRow[];

    return rows.map(mapJoinedRow);
  }

  bookTicketsAtomic(params: {
    bookingId: string;
    userId: string;
    eventId: string;
    tickets: number;
    nowIso: string;
  }): { booking: BookingRecord; event: EventRecord } {
    const execute = this.db.transaction(() => {
      const eventRow = this.db.prepare('SELECT * FROM events WHERE id = ?').get(params.eventId) as
        | Parameters<typeof mapEventRow>[0]
        | undefined;

      if (!eventRow) {
        throw new NotFoundError('Event not found');
      }

      if (new Date(eventRow.date_time).getTime() <= new Date(params.nowIso).getTime()) {
        throw new ValidationError('Cannot book tickets for a past event');
      }

      if (eventRow.seats_available < params.tickets) {
        throw new ConflictError('Not enough seats available for this booking');
      }

      const updateResult = this.db
        .prepare(
          `UPDATE events
           SET seats_available = seats_available - ?, updated_at = ?
           WHERE id = ? AND seats_available >= ?`
        )
        .run(params.tickets, params.nowIso, params.eventId, params.tickets);

      if (updateResult.changes === 0) {
        throw new ConflictError('Not enough seats available for this booking');
      }

      const totalPrice = Math.round(eventRow.ticket_price * params.tickets * 100) / 100;

      this.db
        .prepare(
          `INSERT INTO bookings (id, user_id, event_id, tickets, total_price, booked_at, status, cancelled_at)
           VALUES (?, ?, ?, ?, ?, ?, 'confirmed', NULL)`
        )
        .run(
          params.bookingId,
          params.userId,
          params.eventId,
          params.tickets,
          totalPrice,
          params.nowIso
        );

      const updatedEventRow = this.db
        .prepare('SELECT * FROM events WHERE id = ?')
        .get(params.eventId) as Parameters<typeof mapEventRow>[0];
      const bookingRow = this.db
        .prepare('SELECT * FROM bookings WHERE id = ?')
        .get(params.bookingId) as BookingRow;

      return {
        booking: mapBookingRow(bookingRow),
        event: mapEventRow(updatedEventRow)
      };
    });

    return execute();
  }

  addSeatsAtomic(eventId: string, seats: number, nowIso: string): EventRecord {
    const execute = this.db.transaction(() => {
      const updateResult = this.db
        .prepare(
          `UPDATE events
           SET seats_available = seats_available + ?, updated_at = ?
           WHERE id = ?`
        )
        .run(seats, nowIso, eventId);

      if (updateResult.changes === 0) {
        throw new NotFoundError('Event not found');
      }

      const updatedRow = this.db
        .prepare('SELECT * FROM events WHERE id = ?')
        .get(eventId) as Parameters<typeof mapEventRow>[0];
      return mapEventRow(updatedRow);
    });

    return execute();
  }

  cancelBookingAtomic(params: {
    bookingId: string;
    userId: string;
    nowIso: string;
  }): { booking: BookingRecord; event: EventRecord } {
    const execute = this.db.transaction(() => {
      const bookingRow = this.db
        .prepare('SELECT * FROM bookings WHERE id = ?')
        .get(params.bookingId) as BookingRow | undefined;

      if (!bookingRow) {
        throw new NotFoundError('Booking not found');
      }

      if (bookingRow.user_id !== params.userId) {
        throw new ForbiddenError('You can only cancel your own bookings');
      }

      if (bookingRow.status === 'cancelled') {
        throw new ConflictError('Booking has already been cancelled');
      }

      const eventRow = this.db
        .prepare('SELECT * FROM events WHERE id = ?')
        .get(bookingRow.event_id) as Parameters<typeof mapEventRow>[0] | undefined;

      if (!eventRow) {
        throw new NotFoundError('Event associated with this booking no longer exists');
      }

      if (new Date(eventRow.date_time).getTime() <= new Date(params.nowIso).getTime()) {
        throw new ValidationError('Cannot cancel booking after the event has started');
      }

      const cancelUpdate = this.db
        .prepare(
          `UPDATE bookings
           SET status = 'cancelled', cancelled_at = ?
           WHERE id = ? AND status = 'confirmed'`
        )
        .run(params.nowIso, params.bookingId);

      if (cancelUpdate.changes === 0) {
        throw new ConflictError('Booking has already been cancelled');
      }

      this.db
        .prepare(
          `UPDATE events
           SET seats_available = seats_available + ?, updated_at = ?
           WHERE id = ?`
        )
        .run(bookingRow.tickets, params.nowIso, bookingRow.event_id);

      const updatedBookingRow = this.db
        .prepare('SELECT * FROM bookings WHERE id = ?')
        .get(params.bookingId) as BookingRow;
      const updatedEventRow = this.db
        .prepare('SELECT * FROM events WHERE id = ?')
        .get(bookingRow.event_id) as Parameters<typeof mapEventRow>[0];

      return {
        booking: mapBookingRow(updatedBookingRow),
        event: mapEventRow(updatedEventRow)
      };
    });

    return execute();
  }
}
