import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { createAdminAndLogin, registerUserAndLogin } from '../helpers/authHelper.js';
import { createTestDatabase, type TestDbContext } from '../helpers/testDb.js';

describe('Events CRUD and RBAC Integration (/api/events)', () => {
  let ctx: TestDbContext;
  let app: ReturnType<typeof createApp>;
  let adminToken: string;
  let userToken: string;

  const daysFromNow = (days: number): string => new Date(Date.now() + days * 86_400_000).toISOString();

  beforeEach(async () => {
    ctx = createTestDatabase();
    app = createApp({
      db: ctx.db,
      jwtSecret: 'events-test-secret',
      bcryptRounds: 4
    });

    ({ token: adminToken } = await createAdminAndLogin(ctx.db, app));
    ({ token: userToken } = await registerUserAndLogin(app));
  });

  afterEach(() => {
    ctx.cleanup();
  });

  it('rejects unauthenticated requests to all event endpoints with 401', async () => {
    expect((await request(app).get('/api/events')).status).toBe(401);
    expect((await request(app).get('/api/events/search')).status).toBe(401);
    expect((await request(app).post('/api/events').send({})).status).toBe(401);
    expect((await request(app).put('/api/events/id-1').send({})).status).toBe(401);
    expect((await request(app).delete('/api/events/id-1')).status).toBe(401);
  });

  it('allows admin to create an event and rejects standard users with 403', async () => {
    const payload = {
      eventCode: 'CONF-2027',
      name: 'Cloud Native Summit',
      venue: 'Convention Center',
      category: 'conference',
      dateTime: daysFromNow(14),
      ticketPrice: 149.5,
      seatsAvailable: 200
    };

    const userRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${userToken}`)
      .send(payload);
    expect(userRes.status).toBe(403);

    const adminRes = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(payload);
    expect(adminRes.status).toBe(201);
    expect(adminRes.body.event).toMatchObject({
      eventCode: 'CONF-2027',
      name: 'Cloud Native Summit',
      venue: 'Convention Center',
      category: 'conference',
      ticketPrice: 149.5,
      seatsAvailable: 200
    });
    expect(adminRes.body.event.id).toEqual(expect.any(String));
  });

  it('rejects duplicate event codes (including case-insensitive match) with 409', async () => {
    const base = {
      eventCode: 'ROCK-01',
      name: 'Rock Arena',
      venue: 'Stadium',
      category: 'concert',
      dateTime: daysFromNow(10),
      ticketPrice: 80,
      seatsAvailable: 500
    };

    const first = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(base);
    expect(first.status).toBe(201);

    const duplicate = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ ...base, eventCode: 'rock-01', name: 'Different Show' });

    expect(duplicate.status).toBe(409);
    expect(duplicate.body.error).toMatch(/event code/i);
  });

  it('lists only upcoming events sorted chronologically on GET /api/events', async () => {
    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'PAST-01',
        name: 'Yesterday Show',
        venue: 'Old Hall',
        category: 'theatre',
        dateTime: daysFromNow(-2),
        ticketPrice: 30,
        seatsAvailable: 25
      });

    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'FUT-02',
        name: 'Later Show',
        venue: 'Arena B',
        category: 'concert',
        dateTime: daysFromNow(20),
        ticketPrice: 90,
        seatsAvailable: 50
      });

    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'FUT-01',
        name: 'Soon Show',
        venue: 'Arena A',
        category: 'sports',
        dateTime: daysFromNow(5),
        ticketPrice: 60,
        seatsAvailable: 100
      });

    const listRes = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);

    expect(listRes.status).toBe(200);
    expect(listRes.body.events.map((e: { eventCode: string }) => e.eventCode)).toEqual([
      'FUT-01',
      'FUT-02'
    ]);
  });

  it('allows admin to update an event while enforcing unique event codes and blocking non-admins', async () => {
    const e1 = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'EVT-A',
        name: 'Alpha',
        venue: 'Hall 1',
        category: 'conference',
        dateTime: daysFromNow(5),
        ticketPrice: 40,
        seatsAvailable: 30
      });

    await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'EVT-B',
        name: 'Beta',
        venue: 'Hall 2',
        category: 'conference',
        dateTime: daysFromNow(8),
        ticketPrice: 50,
        seatsAvailable: 40
      });

    const eventId = e1.body.event.id;

    const forbidden = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${userToken}`)
      .send({ name: 'Hacked' });
    expect(forbidden.status).toBe(403);

    const collision = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ eventCode: 'evt-b' });
    expect(collision.status).toBe(409);

    const updated = await request(app)
      .put(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ eventCode: 'EVT-A', name: 'Alpha Updated', ticketPrice: 55 });
    expect(updated.status).toBe(200);
    expect(updated.body.event).toMatchObject({
      id: eventId,
      eventCode: 'EVT-A',
      name: 'Alpha Updated',
      ticketPrice: 55
    });

    const missing = await request(app)
      .put('/api/events/non-existent-id')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ name: 'Ghost' });
    expect(missing.status).toBe(404);
  });

  it('allows admin to delete an event and rejects standard users', async () => {
    const created = await request(app)
      .post('/api/events')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        eventCode: 'DEL-01',
        name: 'Disposable Event',
        venue: 'Room 9',
        category: 'theatre',
        dateTime: daysFromNow(6),
        ticketPrice: 25,
        seatsAvailable: 10
      });
    const eventId = created.body.event.id;

    const userDelete = await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${userToken}`);
    expect(userDelete.status).toBe(403);

    const adminDelete = await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminDelete.status).toBe(200);

    const listRes = await request(app)
      .get('/api/events')
      .set('Authorization', `Bearer ${userToken}`);
    expect(listRes.body.events).toHaveLength(0);

    const secondDelete = await request(app)
      .delete(`/api/events/${eventId}`)
      .set('Authorization', `Bearer ${adminToken}`);
    expect(secondDelete.status).toBe(404);
  });
});
