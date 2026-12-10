import { afterEach, describe, expect, it } from 'vitest';
import { seedDatabase } from '../../src/db/seed.js';
import { createTestDatabase, type TestDbContext } from '../helpers/testDb.js';

describe('Database Seeding', () => {
  const contexts: TestDbContext[] = [];

  afterEach(() => {
    while (contexts.length > 0) {
      contexts.pop()?.cleanup();
    }
  });

  it('seeds admin, demo user, and upcoming sample events idempotently', async () => {
    const ctx = createTestDatabase();
    contexts.push(ctx);

    await seedDatabase(ctx.db, {
      adminName: 'System Admin',
      adminEmail: 'admin@eventhub.local',
      adminPassword: 'Admin@123'
    });

    const firstUsers = ctx.db.prepare('SELECT COUNT(*) AS count FROM users').get() as { count: number };
    const firstEvents = ctx.db.prepare('SELECT COUNT(*) AS count FROM events').get() as { count: number };
    expect(firstUsers.count).toBe(2);
    expect(firstEvents.count).toBeGreaterThanOrEqual(6);

    // Second run should remain idempotent without creating duplicates
    await seedDatabase(ctx.db, {
      adminName: 'System Admin',
      adminEmail: 'admin@eventhub.local',
      adminPassword: 'Admin@123'
    });

    const secondUsers = ctx.db.prepare('SELECT COUNT(*) AS count FROM users').get() as { count: number };
    const secondEvents = ctx.db.prepare('SELECT COUNT(*) AS count FROM events').get() as { count: number };
    expect(secondUsers.count).toBe(firstUsers.count);
    expect(secondEvents.count).toBe(firstEvents.count);
  });
});
