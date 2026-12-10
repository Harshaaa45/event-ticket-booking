import crypto from 'node:crypto';
import type Database from 'better-sqlite3';
import { EventRepository } from '../repositories/eventRepository.js';
import { UserRepository } from '../repositories/userRepository.js';
import { PasswordService } from '../services/passwordService.js';

export interface SeedOptions {
  adminName: string;
  adminEmail: string;
  adminPassword: string;
}

function futureDaysIso(days: number, hourUtc = 18): string {
  const date = new Date(Date.now() + days * 86_400_000);
  date.setUTCHours(hourUtc, 0, 0, 0);
  return date.toISOString();
}

/**
 * Populates an initial admin, demo attendee account, and realistic upcoming events idempotently.
 */
export async function seedDatabase(db: Database.Database, options: SeedOptions): Promise<void> {
  const userRepo = new UserRepository(db);
  const eventRepo = new EventRepository(db);
  const passwordService = new PasswordService(10);
  const nowIso = new Date().toISOString();

  if (!userRepo.findByEmail(options.adminEmail)) {
    const adminHash = await passwordService.hash(options.adminPassword);
    userRepo.create({
      id: crypto.randomUUID(),
      name: options.adminName,
      email: options.adminEmail.toLowerCase(),
      passwordHash: adminHash,
      role: 'admin',
      createdAt: nowIso
    });
  }

  const demoUserEmail = 'attendee@eventhub.local';
  if (!userRepo.findByEmail(demoUserEmail)) {
    const userHash = await passwordService.hash('Attendee@123');
    userRepo.create({
      id: crypto.randomUUID(),
      name: 'Demo Attendee',
      email: demoUserEmail,
      passwordHash: userHash,
      role: 'user',
      createdAt: nowIso
    });
  }

  const sampleEvents = [
    {
      eventCode: 'CON-SYMP-01',
      name: 'Neon Horizons Live Concert',
      venue: 'Jio World Garden, Mumbai',
      category: 'concert',
      dateTime: futureDaysIso(5, 19),
      ticketPrice: 79.99,
      seatsAvailable: 140
    },
    {
      eventCode: 'CONF-TS-02',
      name: 'Crafted Software & AI Summit',
      venue: 'BIEC Convention Hall, Bengaluru',
      category: 'conference',
      dateTime: futureDaysIso(11, 9),
      ticketPrice: 149.0,
      seatsAvailable: 250
    },
    {
      eventCode: 'SPT-CRK-03',
      name: 'Champions Night T20 Derby',
      venue: 'Wankhede Stadium, Mumbai',
      category: 'sports',
      dateTime: futureDaysIso(16, 14),
      ticketPrice: 65.0,
      seatsAvailable: 42
    },
    {
      eventCode: 'THT-CLS-04',
      name: 'The Glass Menagerie Stage Play',
      venue: 'Prithvi Theatre, Mumbai',
      category: 'theatre',
      dateTime: futureDaysIso(21, 18),
      ticketPrice: 45.0,
      seatsAvailable: 0
    },
    {
      eventCode: 'FST-IND-05',
      name: 'Sundown Indie & Jazz Weekend',
      venue: 'Mahalaxmi Racecourse, Mumbai',
      category: 'festival',
      dateTime: futureDaysIso(27, 16),
      ticketPrice: 95.5,
      seatsAvailable: 320
    },
    {
      eventCode: 'WRK-TDD-06',
      name: 'Clean Architecture & TDD Workshop',
      venue: 'T-Hub Innovation Campus, Hyderabad',
      category: 'workshop',
      dateTime: futureDaysIso(33, 10),
      ticketPrice: 39.0,
      seatsAvailable: 28
    }
  ];

  for (const item of sampleEvents) {
    if (!eventRepo.findByEventCode(item.eventCode)) {
      eventRepo.create({
        id: crypto.randomUUID(),
        ...item,
        createdAt: nowIso,
        updatedAt: nowIso
      });
    }
  }
}
