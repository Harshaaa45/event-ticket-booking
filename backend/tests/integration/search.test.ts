import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { createAdminAndLogin, registerUserAndLogin } from '../helpers/authHelper.js';
import { createTestDatabase, type TestDbContext } from '../helpers/testDb.js';

describe('Events Search Integration (GET /api/events/search)', () => {
  let ctx: TestDbContext;
  let app: ReturnType<typeof createApp>;
  let adminToken: string;
  let userToken: string;

  const isoAtDay = (days: number): string => new Date(Date.now() + days * 86_400_000).toISOString();

  beforeEach(async () => {
    ctx = createTestDatabase();
    app = createApp({
      db: ctx.db,
      jwtSecret: 'search-test-secret',
      bcryptRounds: 4
    });

    ({ token: adminToken } = await createAdminAndLogin(ctx.db, app));
    ({ token: userToken } = await registerUserAndLogin(app));

    const fixtures = [
      {
        eventCode: 'JAZZ-01',
        name: 'Midnight Jazz Gala',
        venue: 'Symphony Hall, Mumbai',
        category: 'concert',
        dateTime: isoAtDay(5),
        ticketPrice: 45,
        seatsAvailable: 80
      },
      {
        eventCode: 'TECH-02',
        name: 'TypeScript & AI Conf',
        venue: 'Grand Expo Center, Bengaluru',
        category: 'conference',
        dateTime: isoAtDay(15),
        ticketPrice: 150,
        seatsAvailable: 300
      },
      {
        eventCode: 'SPORT-03',
        name: 'Premier Cricket Finals',
        venue: 'Wankhede Stadium, Mumbai',
        category: 'sports',
        dateTime: isoAtDay(25),
        ticketPrice: 95,
        seatsAvailable: 1200
      },
      {
        eventCode: 'PLAY-04',
        name: 'Hamlet Live Theatre',
        venue: 'Royal Opera House, Mumbai',
        category: 'theatre',
        dateTime: isoAtDay(35),
        ticketPrice: 60,
        seatsAvailable: 40
      }
    ];

    for (const evt of fixtures) {
      await request(app)
        .post('/api/events')
        .set('Authorization', `Bearer ${adminToken}`)
        .send(evt);
    }
  });

  afterEach(() => {
    ctx.cleanup();
  });

  it('filters by name, venue, and category', async () => {
    const byName = await request(app)
      .get('/api/events/search?name=jazz')
      .set('Authorization', `Bearer ${userToken}`);
    expect(byName.status).toBe(200);
    expect(byName.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual(['JAZZ-01']);

    const byVenue = await request(app)
      .get('/api/events/search?venue=Mumbai')
      .set('Authorization', `Bearer ${userToken}`);
    expect(byVenue.status).toBe(200);
    expect(byVenue.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
      'JAZZ-01',
      'SPORT-03',
      'PLAY-04'
    ]);

    const byCategory = await request(app)
      .get('/api/events/search?category=CONFERENCE')
      .set('Authorization', `Bearer ${userToken}`);
    expect(byCategory.status).toBe(200);
    expect(byCategory.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual(['TECH-02']);
  });

  it('filters by price range and date range including combined criteria', async () => {
    const byPrice = await request(app)
      .get('/api/events/search?minPrice=50&maxPrice=100')
      .set('Authorization', `Bearer ${userToken}`);
    expect(byPrice.status).toBe(200);
    expect(byPrice.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
      'SPORT-03',
      'PLAY-04'
    ]);

    const startDate = isoAtDay(10);
    const endDate = isoAtDay(28);
    const byDateRange = await request(app)
      .get(`/api/events/search?startDate=${encodeURIComponent(startDate)}&endDate=${encodeURIComponent(endDate)}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(byDateRange.status).toBe(200);
    expect(byDateRange.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
      'TECH-02',
      'SPORT-03'
    ]);

    const combined = await request(app)
      .get('/api/events/search?venue=Mumbai&minPrice=55&category=theatre')
      .set('Authorization', `Bearer ${userToken}`);
    expect(combined.status).toBe(200);
    expect(combined.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual(['PLAY-04']);
  });

  it('rejects invalid price or date query parameters with 400', async () => {
    const badPrice = await request(app)
      .get('/api/events/search?minPrice=abc')
      .set('Authorization', `Bearer ${userToken}`);
    expect(badPrice.status).toBe(400);

    const invertedPrice = await request(app)
      .get('/api/events/search?minPrice=200&maxPrice=50')
      .set('Authorization', `Bearer ${userToken}`);
    expect(invertedPrice.status).toBe(400);
  });
});
