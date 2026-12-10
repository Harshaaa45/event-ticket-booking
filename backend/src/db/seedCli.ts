import { loadConfig } from '../config/env.js';
import { createDatabaseConnection } from './connection.js';
import { runMigrations } from './migrate.js';
import { seedDatabase } from './seed.js';

async function main(): Promise<void> {
  const config = loadConfig();
  const db = createDatabaseConnection(config.databasePath);
  try {
    runMigrations(db);
    await seedDatabase(db, {
      adminName: config.adminName,
      adminEmail: config.adminEmail,
      adminPassword: config.adminPassword
    });
    console.log(`Database seeded successfully at ${config.databasePath}`);
  } finally {
    db.close();
  }
}

main().catch((error) => {
  console.error('Failed to seed database:', error);
  process.exit(1);
});
