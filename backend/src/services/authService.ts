import crypto from 'node:crypto';
import { ConflictError, UnauthorizedError } from '../errors/AppError.js';
import type { UserRepository } from '../repositories/userRepository.js';
import type { PublicUser, UserRecord } from '../types/domain.js';
import type { LoginInput, RegisterInput } from '../validators/authValidator.js';
import type { PasswordService } from './passwordService.js';
import type { TokenService } from './tokenService.js';

export interface AuthResult {
  token: string;
  user: PublicUser;
}

function toPublicUser(user: UserRecord): PublicUser {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role
  };
}

/**
 * Handles user registration, credential verification, and access token issuance.
 */
export class AuthService {
  constructor(
    private readonly userRepository: UserRepository,
    private readonly passwordService: PasswordService,
    private readonly tokenService: TokenService
  ) {}

  async register(input: RegisterInput): Promise<AuthResult> {
    const existing = this.userRepository.findByEmail(input.email);
    if (existing) {
      throw new ConflictError('An account with this email already exists');
    }

    const passwordHash = await this.passwordService.hash(input.password);
    const created = this.userRepository.create({
      id: crypto.randomUUID(),
      name: input.name,
      email: input.email,
      passwordHash,
      role: 'user',
      createdAt: new Date().toISOString()
    });

    const token = this.tokenService.sign({
      userId: created.id,
      email: created.email,
      role: created.role,
      name: created.name
    });

    return {
      token,
      user: toPublicUser(created)
    };
  }

  async login(input: LoginInput): Promise<AuthResult> {
    const user = this.userRepository.findByEmail(input.email);
    if (!user) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const valid = await this.passwordService.verify(input.password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedError('Invalid email or password');
    }

    const token = this.tokenService.sign({
      userId: user.id,
      email: user.email,
      role: user.role,
      name: user.name
    });

    return {
      token,
      user: toPublicUser(user)
    };
  }

  getProfile(userId: string): PublicUser {
    const user = this.userRepository.findById(userId);
    if (!user) {
      throw new UnauthorizedError('User account no longer exists');
    }
    return toPublicUser(user);
  }
}
