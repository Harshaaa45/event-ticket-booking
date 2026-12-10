import jwt, { type SignOptions } from 'jsonwebtoken';
import { UnauthorizedError } from '../errors/AppError.js';
import type { AuthTokenPayload } from '../types/domain.js';

/**
 * Issues and verifies JWT access tokens for authenticated API requests.
 */
export class TokenService {
  constructor(
    private readonly secret: string,
    private readonly expiresIn: string = '24h'
  ) {}

  sign(payload: AuthTokenPayload): string {
    const options: SignOptions = {
      expiresIn: this.expiresIn as SignOptions['expiresIn']
    };
    return jwt.sign(payload, this.secret, options);
  }

  verify(token: string): AuthTokenPayload {
    try {
      const decoded = jwt.verify(token, this.secret);
      if (
        typeof decoded !== 'object' ||
        decoded === null ||
        typeof decoded.userId !== 'string' ||
        typeof decoded.email !== 'string' ||
        (decoded.role !== 'user' && decoded.role !== 'admin') ||
        typeof decoded.name !== 'string'
      ) {
        throw new UnauthorizedError('Invalid or expired authentication token');
      }

      return {
        userId: decoded.userId,
        email: decoded.email,
        role: decoded.role,
        name: decoded.name
      };
    } catch {
      throw new UnauthorizedError('Invalid or expired authentication token');
    }
  }
}
