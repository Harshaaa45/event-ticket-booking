import { createApp } from './app.js';
import { loadConfig } from './config/env.js';
import { createDatabaseConnection } from './db/connection.js';
import { runMigrations } from './db/migrate.js';
import { seedDatabase } from './db/seed.js';

async function bootstrap(): Promise<void> {
  const config = loadConfig();
  const db = createDatabaseConnection(config.databasePath);
  runMigrations(db);
  await seedDatabase(db, {
    adminName: config.adminName,
    adminEmail: config.adminEmail,
    adminPassword: config.adminPassword
  });

  const app = createApp({
    db,
    jwtSecret: config.jwtSecret,
    jwtExpiresIn: config.jwtExpiresIn,
    corsOrigin: config.corsOrigin
  });

  const server = app.listen(config.port, () => {
    console.log(`Event Ticket Booking API listening on http://localhost:${config.port}`);
  });

  const shutdown = () => {
    server.close(() => {
      db.close();
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

bootstrap().catch((error) => {
  console.error('Failed to start backend server:', error);
  process.exit(1);
});
