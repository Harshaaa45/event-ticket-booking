import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../src/app.js';
import { createTestDatabase, type TestDbContext } from '../helpers/testDb.js';

describe('Auth API Integration (/api/auth)', () => {
  let ctx: TestDbContext;
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    ctx = createTestDatabase();
    app = createApp({
      db: ctx.db,
      jwtSecret: 'integration-test-jwt-secret',
      jwtExpiresIn: '1h',
      corsOrigin: 'http://localhost:5173',
      bcryptRounds: 4
    });
  });

  afterEach(() => {
    ctx.cleanup();
  });

  describe('POST /api/auth/register', () => {
    it('registers a new standard user and returns JWT without passwordHash', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Harshad Ghadage',
        email: 'harshad@example.com',
        password: 'Password@123'
      });

      expect(res.status).toBe(201);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user).toMatchObject({
        name: 'Harshad Ghadage',
        email: 'harshad@example.com',
        role: 'user'
      });
      expect(res.body.user.id).toEqual(expect.any(String));
      expect(res.body.user.passwordHash).toBeUndefined();
    });

    it('never allows privilege escalation via role field on public registration', async () => {
      const res = await request(app).post('/api/auth/register').send({
        name: 'Sneaky User',
        email: 'sneaky@example.com',
        password: 'Password@123',
        role: 'admin'
      });

      expect(res.status).toBe(201);
      expect(res.body.user.role).toBe('user');
    });

    it('rejects duplicate email case-insensitively with 409', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Alice',
        email: 'alice@example.com',
        password: 'Password@123'
      });

      const dup = await request(app).post('/api/auth/register').send({
        name: 'Alice Two',
        email: 'ALICE@example.com',
        password: 'Password@123'
      });

      expect(dup.status).toBe(409);
      expect(dup.body.error).toMatch(/email/i);
    });

    it('rejects invalid name, malformed email, and short password with 400', async () => {
      const badEmail = await request(app).post('/api/auth/register').send({
        name: 'Bob',
        email: 'not-an-email',
        password: 'Password@123'
      });
      expect(badEmail.status).toBe(400);

      const shortPass = await request(app).post('/api/auth/register').send({
        name: 'Bob',
        email: 'bob@example.com',
        password: '123'
      });
      expect(shortPass.status).toBe(400);

      const blankName = await request(app).post('/api/auth/register').send({
        name: '   ',
        email: 'bob@example.com',
        password: 'Password@123'
      });
      expect(blankName.status).toBe(400);
    });
  });

  describe('POST /api/auth/login', () => {
    it('logs in an existing user with case-insensitive email', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Jane Doe',
        email: 'Jane@Example.com',
        password: 'Password@123'
      });

      const res = await request(app).post('/api/auth/login').send({
        email: 'jane@example.com',
        password: 'Password@123'
      });

      expect(res.status).toBe(200);
      expect(res.body.token).toEqual(expect.any(String));
      expect(res.body.user).toMatchObject({
        name: 'Jane Doe',
        email: 'jane@example.com',
        role: 'user'
      });
    });

    it('rejects wrong password or unknown email with 401', async () => {
      await request(app).post('/api/auth/register').send({
        name: 'Jane Doe',
        email: 'jane@example.com',
        password: 'Password@123'
      });

      const wrongPass = await request(app).post('/api/auth/login').send({
        email: 'jane@example.com',
        password: 'WrongPassword@123'
      });
      expect(wrongPass.status).toBe(401);

      const unknownEmail = await request(app).post('/api/auth/login').send({
        email: 'nobody@example.com',
        password: 'Password@123'
      });
      expect(unknownEmail.status).toBe(401);
    });
  });

  describe('GET /api/auth/me', () => {
    it('returns current user when authenticated and rejects missing/invalid token', async () => {
      const reg = await request(app).post('/api/auth/register').send({
        name: 'Me User',
        email: 'me@example.com',
        password: 'Password@123'
      });

      const me = await request(app)
        .get('/api/auth/me')
        .set('Authorization', `Bearer ${reg.body.token}`);

      expect(me.status).toBe(200);
      expect(me.body.user).toMatchObject({
        email: 'me@example.com',
        name: 'Me User',
        role: 'user'
      });

      const noAuth = await request(app).get('/api/auth/me');
      expect(noAuth.status).toBe(401);

      const badAuth = await request(app)
        .get('/api/auth/me')
        .set('Authorization', 'Bearer invalid-token');
      expect(badAuth.status).toBe(401);
    });
  });
});
