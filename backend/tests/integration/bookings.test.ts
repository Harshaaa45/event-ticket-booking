import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { createAdminAndLogin, registerUserAndLogin } from '../helpers/authHelper.js';
import { createTestDatabase, type TestDbContext } from '../helpers/testDb.js';

describe('Bookings, Seats, and Cancellations Integration', () => {
  let ctx: TestDbContext;
  let app: ReturnType<typeof createApp>;
  let adminToken: string;
  let userToken: string;
  let otherUserToken: string;

  const offsetMinutes = (minutes: number): string =>
    new Date(Date.now() + minutes * 60_000).toISOString();

  async function createEvent(overrides: Partial<{
    eventCode: string;
    name: string;
    venue: string;
    category: string;
    dateTime: string;
    ticketPrice: number;
    seatsAvailable: number;
  }> = {}) {
    const res = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: overrides.eventCode ?? `EVT-${Math.random().toString(36).slice(2, 7)}`,
        name: overrides.name ?? 'Live Concert',
        venue: overrides.venue ?? 'City Arena',
        category: overrides.category ?? 'concert',
        dateTime: overrides.dateTime ?? offsetMinutes(60 * 24),
        ticketPrice: overrides.ticketPrice ?? 49.5,
        seatsAvailable: overrides.seatsAvailable ?? 10
      });
    return res.body.event as {
      id: string;
      eventCode: string;
      name: string;
      ticketPrice: number;
      seatsAvailable: number;
      dateTime: string;
    };
  }

  beforeEach(async () => {
    ctx = createTestDatabase();
    app = createApp({
      db: ctx.db,
      jwtSecret: 'bookings-test-secret',
      bcryptRounds: 4
    });

    ({ token: adminToken } = await createAdminAndLogin(ctx.db, app));
    ({ token: userToken } = await registerUserAndLogin(app, 'alice@example.com', 'Alice'));
    ({ token: otherUserToken } = await registerUserAndLogin(app, 'bob@example.com', 'Bob'));
  });

  afterEach(() => {
    ctx.cleanup();
  });

  it('rejects unauthenticated booking and seat requests with 401', async () => {
    expect((await request(app).post('/api/events/e1/book').send({ tickets: 1 })).status).toBe(401);
    expect((await request(app).post('/api/events/e1/add-seats').send({ seats: 10 })).status).toBe(401);
    expect((await request(app).get('/api/bookings/me')).status).toBe(401);
    expect((await request(app).post('/api/bookings/b1/cancel')).status).toBe(401);
  });

  it('books tickets, decrements seats, records totalPrice snapshot, and lists in /api/bookings/me', async () => {
    const event = await createEvent({ ticketPrice: 75.25, seatsAvailable: 10 });

    const bookRes = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 3 });

    expect(bookRes.status).toBe(201);
    expect(bookRes.body.booking).toMatchObject({
      eventId: event.id,
      tickets: 3,
      totalPrice: 225.75,
      status: 'confirmed'
    });
    expect(bookRes.body.booking.bookedAt).toEqual(expect.any(String));
    expect(bookRes.body.event.seatsAvailable).toBe(7);

    // Updating event price afterwards must not alter existing booking totalPrice
    await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ticketPrice: 200 });

    const myBookings = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${userToken}`);

    expect(myBookings.status).toBe(200);
    expect(myBookings.body.bookings).toHaveLength(1);
    expect(myBookings.body.bookings[0]).toMatchObject({
      id: bookRes.body.booking.id,
      tickets: 3,
      totalPrice: 225.75,
      status: 'confirmed',
      eventCode: event.eventCode,
      eventName: event.name
    });

    // Other user has no bookings
    const bobBookings = await request(app)
      .get('/api/bookings/me')
      .set('Authorization', `Bearer ${otherUserToken}`);
    expect(bobBookings.body.bookings).toEqual([]);
  });

  it('rejects invalid ticket counts and over-capacity bookings without changing seatsAvailable', async () => {
    const event = await createEvent({ seatsAvailable: 4 });

    for (const invalidTickets of [0, -1, 1.5, '2']) {
      const bad = await request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: invalidTickets });
      expect(bad.status).toBe(400);
    }

    const tooMany = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 5 });
    expect(tooMany.status).toBe(409);

    const eventsAfter = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);
    expect(eventsAfter.body.events[0].seatsAvailable).toBe(4);
  });

  it('prevents overselling when concurrent booking requests arrive for limited seats', async () => {
    const event = await createEvent({ seatsAvailable: 5 });

    const [r1, r2] = await Promise.all([
      request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${userToken}`)
        .send({ tickets: 3 }),
      request(app)
        .post(`/api/events/${event.id}/book`)
        .set('Authorization', `Bearer ${otherUserToken}`)
        .send({ tickets: 3 })
    ]);

    const statuses = [r1.status, r2.status].sort((a, b) => a - b);
    expect(statuses).toEqual([201, 409]);

    const eventsAfter = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);
    expect(eventsAfter.body.events[0].seatsAvailable).toBe(2);
  });

  it('rejects booking for past events without modifying seatsAvailable', async () => {
    const pastEvent = await createEvent({
      dateTime: offsetMinutes(-60),
      seatsAvailable: 20
    });

    const res = await request(app)
      .post(`/api/events/${pastEvent.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 2 });

    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/past/i);

    const allEvents = await request(app)
      .get('/api/events?includePast=true')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(allEvents.body.events[0].seatsAvailable).toBe(20);
  });

  it('allows admin to add seats and blocks non-admins or invalid seat counts', async () => {
    const event = await createEvent({ seatsAvailable: 10 });

    const userAttempt = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ seats: 50 });
    expect(userAttempt.status).toBe(403);

    const invalidAttempt = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 0 });
    expect(invalidAttempt.status).toBe(400);

    const adminAdd = await request(app)
      .post(`/api/events/${event.id}/add-seats`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ seats: 50 });
    expect(adminAdd.status).toBe(200);
    expect(adminAdd.body.event.seatsAvailable).toBe(60);
  });

  it('allows owner to cancel before event starts, returns seats, blocks double cancel and non-owners', async () => {
    const event = await createEvent({ seatsAvailable: 10 });
    const bookingRes = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 4 });
    const bookingId = bookingRes.body.booking.id;

    // Different user or admin cannot cancel someone else's booking
    const otherCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${otherUserToken}`);
    expect(otherCancel.status).toBe(403);

    const adminCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminCancel.status).toBe(403);

    // Owner cancels successfully
    const cancelRes = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.booking.status).toBe('cancelled');
    expect(cancelRes.body.event.seatsAvailable).toBe(10);

    // Double cancellation rejected and seats do not exceed 10
    const secondCancel = await request(app)
      .post(`/api/bookings/${bookingId}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(secondCancel.status).toBe(409);

    const eventsAfter = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);
    expect(eventsAfter.body.events[0].seatsAvailable).toBe(10);
  });

  it('rejects cancellation once the event has started', async () => {
    const event = await createEvent({ dateTime: offsetMinutes(60), seatsAvailable: 10 });
    const bookingRes = await request(app)
      .post(`/api/events/${event.id}/book`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ tickets: 2 });

    // Move event dateTime into the past (simulating time passing past event start)
    await request(app)
      .put(`/api/events/${event.id}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ dateTime: offsetMinutes(-5) });

    const cancelRes = await request(app)
      .post(`/api/bookings/${bookingRes.body.booking.id}/cancel`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(cancelRes.status).toBe(400);
    expect(cancelRes.body.error).toMatch(/started/i);
  });
});
