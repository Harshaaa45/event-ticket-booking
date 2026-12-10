import { ValidationError } from '../errors/AppError.js';

export interface RegisterInput {
  name: string;
  email: string;
  password: string;
}

export interface LoginInput {
  email: string;
  password: string;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validateRegisterInput(body: unknown): RegisterInput {
  if (!body || typeof body !== 'object') {
    throw new ValidationError('Request body must be a JSON object');
  }

  const record = body as Record<string, unknown>;
  const name = typeof record.name === 'string' ? record.name.trim() : '';
  const email = typeof record.email === 'string' ? record.email.trim().toLowerCase() : '';
  const password = typeof record.password === 'string' ? record.password : '';

  if (name.length < 2) {
    throw new ValidationError('Name must be at least 2 characters long');
  }
  if (!EMAIL_PATTERN.test(email)) {
    throw new ValidationError('Please provide a valid email address');
  }
  if (password.length < 8) {
    throw new ValidationError('Password must be at least 8 characters long');
  }

  return { name, email, password };
}

export function validateLoginInput(body: unknown): LoginInput {
  if (!body || typeof body !== 'object') {
    throw new ValidationError('Request body must be a JSON object');
  }

  const record = body as Record<string, unknown>;
  const email = typeof record.email === 'string' ? record.email.trim().toLowerCase() : '';
  const password = typeof record.password === 'string' ? record.password : '';

  if (!EMAIL_PATTERN.test(email)) {
    throw new ValidationError('Please provide a valid email address');
  }
  if (!password) {
    throw new ValidationError('Password is required');
  }

  return { email, password };
}
