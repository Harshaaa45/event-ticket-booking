import dotenv from 'dotenv';
import path from 'node:path';

dotenv.config();

export interface AppConfig {
  port: number;
  jwtSecret: string;
  jwtExpiresIn: string;
  databasePath: string;
  corsOrigin: string;
  adminName: string;
  adminEmail: string;
  adminPassword: string;
}

/**
 * Loads runtime configuration from environment variables with safe development defaults.
 */
export function loadConfig(): AppConfig {
  const defaultDbPath = path.resolve(process.cwd(), 'data', 'events.db');
  return {
    port: Number(process.env.PORT ?? 4000),
    jwtSecret: process.env.JWT_SECRET ?? 'dev-event-ticket-booking-secret-key',
    jwtExpiresIn: process.env.JWT_EXPIRES_IN ?? '24h',
    databasePath: process.env.DATABASE_PATH ?? defaultDbPath,
    corsOrigin: process.env.CORS_ORIGIN ?? 'http://localhost:5173',
    adminName: process.env.ADMIN_NAME ?? 'System Admin',
    adminEmail: process.env.ADMIN_EMAIL ?? 'admin@eventhub.local',
    adminPassword: process.env.ADMIN_PASSWORD ?? 'Admin@123'
  };
}
