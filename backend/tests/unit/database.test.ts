import fs from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { createDatabaseConnection } from '../../src/db/connection.js';
import { runMigrations } from '../../src/db/migrate.js';
import { createTestDatabase, type TestDbContext } from '../helpers/testDb.js';

describe('Database Connection and Schema Persistence', () => {
  const contexts: TestDbContext[] = [];

  afterEach(() => {
    while (contexts.length > 0) {
      contexts.pop()?.cleanup();
    }
  });

  it('creates an actual SQLite database file on disk and enforces foreign keys', () => {
    const ctx = createTestDatabase();
    contexts.push(ctx);

    expect(fs.existsSync(ctx.dbPath)).toBe(true);

    const fkRow = ctx.db.pragma('foreign_keys', { simple: true });
    expect(fkRow).toBe(1);

    const tables = ctx.db
      .prepare("SELECT name FROM sqlite_master WHERE type='table' AND name IN ('users', 'events', 'bookings')")
      .all() as Array<{ name: string }>;

    expect(tables.map((t) => t.name).sort()).toEqual(['bookings', 'events', 'users']);
  });

  it('persists data across closing and reopening the SQLite file', () => {
    const ctx = createTestDatabase();
    contexts.push(ctx);

    ctx.db
      .prepare(
        `INSERT INTO users (id, name, email, password_hash, role, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .run('user-1', 'Alice', 'alice@example.com', 'hash', 'user', new Date().toISOString());

    ctx.db.close();

    const reopened = createDatabaseConnection(ctx.dbPath);
    runMigrations(reopened);
    const user = reopened.prepare('SELECT id, name, email, role FROM users WHERE id = ?').get('user-1') as {
      id: string;
      name: string;
      email: string;
      role: string;
    };
    reopened.close();

    expect(user).toEqual({
      id: 'user-1',
      name: 'Alice',
      email: 'alice@example.com',
      role: 'user'
    });
  });

  it('enforces case-insensitive uniqueness on event_code', () => {
    const ctx = createTestDatabase();
    contexts.push(ctx);

    const insertEvent = ctx.db.prepare(
      `INSERT INTO events (id, event_code, name, venue, category, date_time, ticket_price, seats_available, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    const now = new Date().toISOString();
    const future = new Date(Date.now() + 86_400_000).toISOString();

    insertEvent.run('evt-1', 'CONF-2027', 'Tech Summit', 'Hall A', 'conference', future, 99.5, 100, now, now);

    expect(() =>
      insertEvent.run('evt-2', 'conf-2027', 'Other Summit', 'Hall B', 'conference', future, 50, 20, now, now)
    ).toThrow(/UNIQUE/i);
  });
});
