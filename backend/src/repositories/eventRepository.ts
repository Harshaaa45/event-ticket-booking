import type Database from 'better-sqlite3';
import type { EventRecord } from '../types/domain.js';
import type { EventSearchFilters, UpdateEventInput } from '../validators/eventValidator.js';

interface EventRow {
  id: string;
  event_code: string;
  name: string;
  venue: string;
  category: string;
  date_time: string;
  ticket_price: number;
  seats_available: number;
  created_at: string;
  updated_at: string;
}

function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, '\\$&');
}

export function mapEventRow(row: EventRow): EventRecord {
  return {
    id: row.id,
    eventCode: row.event_code,
    name: row.name,
    venue: row.venue,
    category: row.category,
    dateTime: row.date_time,
    ticketPrice: row.ticket_price,
    seatsAvailable: row.seats_available,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

/**
 * Persistence gateway for events in SQLite.
 */
export class EventRepository {
  constructor(private readonly db: Database.Database) {}

  findById(id: string): EventRecord | null {
    const row = this.db.prepare('SELECT * FROM events WHERE id = ?').get(id) as EventRow | undefined;
    return row ? mapEventRow(row) : null;
  }

  findByEventCode(eventCode: string): EventRecord | null {
    const row = this.db
      .prepare('SELECT * FROM events WHERE event_code = ?')
      .get(eventCode.trim()) as EventRow | undefined;
    return row ? mapEventRow(row) : null;
  }

  listUpcoming(nowIso: string, includePast = false): EventRecord[] {
    const sql = includePast
      ? 'SELECT * FROM events ORDER BY date_time ASC'
      : 'SELECT * FROM events WHERE date_time > ? ORDER BY date_time ASC';
    const rows = (includePast
      ? this.db.prepare(sql).all()
      : this.db.prepare(sql).all(nowIso)) as EventRow[];
    return rows.map(mapEventRow);
  }

  search(filters: EventSearchFilters, nowIso: string): EventRecord[] {
    const conditions: string[] = [];
    const params: unknown[] = [];

    if (!filters.includePast) {
      conditions.push('date_time > ?');
      params.push(nowIso);
    }
    if (filters.name) {
      conditions.push("LOWER(name) LIKE ? ESCAPE '\\'");
      params.push(`%${escapeLikePattern(filters.name.toLowerCase())}%`);
    }
    if (filters.venue) {
      conditions.push("LOWER(venue) LIKE ? ESCAPE '\\'");
      params.push(`%${escapeLikePattern(filters.venue.toLowerCase())}%`);
    }
    if (filters.category) {
      conditions.push('LOWER(category) = ?');
      params.push(filters.category.toLowerCase());
    }
    if (filters.startDate) {
      conditions.push('date_time >= ?');
      params.push(filters.startDate);
    }
    if (filters.endDate) {
      conditions.push('date_time <= ?');
      params.push(filters.endDate);
    }
    if (filters.minPrice !== undefined) {
      conditions.push('ticket_price >= ?');
      params.push(filters.minPrice);
    }
    if (filters.maxPrice !== undefined) {
      conditions.push('ticket_price <= ?');
      params.push(filters.maxPrice);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const rows = this.db
      .prepare(`SELECT * FROM events ${whereClause} ORDER BY date_time ASC`)
      .all(...params) as EventRow[];

    return rows.map(mapEventRow);
  }

  create(event: EventRecord): EventRecord {
    this.db
      .prepare(
        `INSERT INTO events (
          id, event_code, name, venue, category, date_time, ticket_price, seats_available, created_at, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
      )
      .run(
        event.id,
        event.eventCode,
        event.name,
        event.venue,
        event.category,
        event.dateTime,
        event.ticketPrice,
        event.seatsAvailable,
        event.createdAt,
        event.updatedAt
      );
    return event;
  }

  update(id: string, updates: UpdateEventInput, updatedAt: string): EventRecord | null {
    const existing = this.findById(id);
    if (!existing) return null;

    const merged: EventRecord = {
      ...existing,
      ...updates,
      updatedAt
    };

    this.db
      .prepare(
        `UPDATE events
         SET event_code = ?, name = ?, venue = ?, category = ?, date_time = ?,
             ticket_price = ?, seats_available = ?, updated_at = ?
         WHERE id = ?`
      )
      .run(
        merged.eventCode,
        merged.name,
        merged.venue,
        merged.category,
        merged.dateTime,
        merged.ticketPrice,
        merged.seatsAvailable,
        merged.updatedAt,
        id
      );

    return merged;
  }

  delete(id: string): boolean {
    const result = this.db.prepare('DELETE FROM events WHERE id = ?').run(id);
    return result.changes > 0;
  }
}
