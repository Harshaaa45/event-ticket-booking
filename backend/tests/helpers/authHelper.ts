import crypto from 'node:crypto';
import request from 'supertest';
import type Database from 'better-sqlite3';
import type { Express } from 'express';
import { PasswordService } from '../../src/services/passwordService.js';

export async function createAdminAndLogin(
  db: Database.Database,
  app: Express,
  email = 'admin@example.com'
): Promise<{ token: string; userId: string }> {
  const passwordService = new PasswordService(4);
  const hash = await passwordService.hash('AdminPass@123');
  const userId = crypto.randomUUID();

  db.prepare(
    `INSERT INTO users (id, name, email, password_hash, role, created_at)
     VALUES (?, ?, ?, ?, 'admin', ?)`
  ).run(userId, 'Admin User', email.toLowerCase(), hash, new Date().toISOString());

  const res = await request(app).post('/api/auth/login').send({
    email,
    password: 'AdminPass@123'
  });

  return { token: res.body.token, userId };
}

export async function registerUserAndLogin(
  app: Express,
  email = 'user@example.com',
  name = 'Regular User'
): Promise<{ token: string; userId: string }> {
  const res = await request(app).post('/api/auth/register').send({
    name,
    email,
    password: 'UserPass@123'
  });

  return { token: res.body.token, userId: res.body.user.id };
}
