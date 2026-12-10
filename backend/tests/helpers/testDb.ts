import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import crypto from 'node:crypto';
import type Database from 'better-sqlite3';
import { createDatabaseConnection } from '../../src/db/connection.js';
import { runMigrations } from '../../src/db/migrate.js';

export interface TestDbContext {
  db: Database.Database;
  dbPath: string;
  cleanup: () => void;
}

/**
 * Creates a real file-based SQLite database in an isolated temporary directory
 * for testing persistence, transactions, and constraints without :memory:.
 */
export function createTestDatabase(): TestDbContext {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'event-booking-test-'));
  const dbPath = path.join(dir, `${crypto.randomUUID()}.db`);
  const db = createDatabaseConnection(dbPath);
  runMigrations(db);

  return {
    db,
    dbPath,
    cleanup: () => {
      if (db.open) {
        db.close();
      }
      fs.rmSync(dir, { recursive: true, force: true });
    }
  };
}
