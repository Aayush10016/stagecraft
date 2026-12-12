import { describe, expect, it } from 'vitest';
import { registerBodySchema } from '../../src/http/validators/auth.validators';

describe('registration password length', () => {
  const user = { name: 'Test Patron', email: 'patron@example.com' };

  it('accepts the maximum password length supported by bcrypt', () => {
    expect(registerBodySchema.safeParse({ ...user, password: 'é'.repeat(36) }).success).toBe(true);
  });

  it('rejects passwords that bcrypt would truncate', () => {
    expect(registerBodySchema.safeParse({ ...user, password: 'é'.repeat(37) }).success).toBe(false);
  });
});
