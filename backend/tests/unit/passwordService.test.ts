import { describe, expect, it } from 'vitest';
import { PasswordService } from '../../src/services/passwordService.js';

describe('PasswordService', () => {
  const passwordService = new PasswordService(4);

  it('hashes a password without returning plaintext', async () => {
    const hash = await passwordService.hash('StrongPass1!');
    expect(hash).toBeTruthy();
    expect(hash).not.toBe('StrongPass1!');
    expect(hash.startsWith('$2')).toBe(true);
  });

  it('verifies matching password and rejects incorrect password', async () => {
    const hash = await passwordService.hash('MySecret#2026');
    await expect(passwordService.verify('MySecret#2026', hash)).resolves.toBe(true);
    await expect(passwordService.verify('WrongPass#2026', hash)).resolves.toBe(false);
  });
});
