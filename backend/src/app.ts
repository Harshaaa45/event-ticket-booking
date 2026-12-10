import cors from 'cors';
import express, { type Express } from 'express';
import helmet from 'helmet';
import type Database from 'better-sqlite3';
import { AuthController } from './controllers/authController.js';
import { BookingController } from './controllers/bookingController.js';
import { EventController } from './controllers/eventController.js';
import { createAuthenticateMiddleware } from './middleware/authenticate.js';
import { errorHandler } from './middleware/errorHandler.js';
import { BookingRepository } from './repositories/bookingRepository.js';
import { EventRepository } from './repositories/eventRepository.js';
import { UserRepository } from './repositories/userRepository.js';
import { createAuthRouter } from './routes/authRoutes.js';
import { createBookingRouter } from './routes/bookingRoutes.js';
import { createEventRouter } from './routes/eventRoutes.js';
import { AuthService } from './services/authService.js';
import { BookingService } from './services/bookingService.js';
import { EventService } from './services/eventService.js';
import { PasswordService } from './services/passwordService.js';
import { TokenService } from './services/tokenService.js';

export interface AppDependencies {
  db: Database.Database;
  jwtSecret: string;
  jwtExpiresIn?: string;
  corsOrigin?: string;
  bcryptRounds?: number;
}

/**
 * Creates a configured Express application wired with repositories, services, and routes.
 */
export function createApp(deps: AppDependencies): Express {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: deps.corsOrigin ?? 'http://localhost:5173',
      credentials: false
    })
  );
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  const passwordService = new PasswordService(deps.bcryptRounds ?? 10);
  const tokenService = new TokenService(deps.jwtSecret, deps.jwtExpiresIn ?? '24h');
  const authenticate = createAuthenticateMiddleware(tokenService);

  const userRepository = new UserRepository(deps.db);
  const authService = new AuthService(userRepository, passwordService, tokenService);
  const authController = new AuthController(authService);

  const eventRepository = new EventRepository(deps.db);
  const eventService = new EventService(eventRepository);
  const eventController = new EventController(eventService);

  const bookingRepository = new BookingRepository(deps.db);
  const bookingService = new BookingService(bookingRepository);
  const bookingController = new BookingController(bookingService);

  app.use('/api/auth', createAuthRouter(authController, authenticate));
  app.use('/api/events', createEventRouter(eventController, bookingController, authenticate));
  app.use('/api/bookings', createBookingRouter(bookingController, authenticate));

  app.use((_req, res) => {
    res.status(404).json({ error: 'Route not found', code: 'NOT_FOUND' });
  });

  app.use(errorHandler);

  return app;
}
