import type { Request, Response } from 'express';
import { UnauthorizedError } from '../errors/AppError.js';
import type { AuthService } from '../services/authService.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { validateLoginInput, validateRegisterInput } from '../validators/authValidator.js';

/**
 * HTTP handlers for authentication endpoints.
 */
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  register = asyncHandler(async (req: Request, res: Response) => {
    const input = validateRegisterInput(req.body);
    const result = await this.authService.register(input);
    res.status(201).json(result);
  });

  login = asyncHandler(async (req: Request, res: Response) => {
    const input = validateLoginInput(req.body);
    const result = await this.authService.login(input);
    res.status(200).json(result);
  });

  me = asyncHandler((req: Request, res: Response) => {
    if (!req.user) {
      throw new UnauthorizedError('Authentication required');
    }
    const user = this.authService.getProfile(req.user.userId);
    res.status(200).json({ user });
  });
}
