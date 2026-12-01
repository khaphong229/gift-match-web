import { describe, expect, it } from 'vitest';
import type { AuthUser } from '../types';
import { isAdminUser } from './roleUtils';

const createUser = (overrides: Pick<AuthUser, 'id' | 'email'> & Partial<AuthUser>): AuthUser => ({
  name: '',
  initials: '',
  coinBalance: 0,
  tier: '',
  notificationsCount: 0,
  ...overrides,
});

describe('roleUtils - isAdminUser', () => {
  it('returns false when user is null or undefined', () => {
    expect(isAdminUser(null)).toBeFalsy();
    expect(isAdminUser()).toBeFalsy();
  });

  it('returns false when user has no role defined', () => {
    const user = createUser({ id: 1, email: 'test@example.com' });
    expect(isAdminUser(user)).toBeFalsy();
  });

  it('returns true when role is string "admin" or "ADMIN"', () => {
    const user1 = createUser({ id: 1, email: 'admin@giftmatch.vn', role: 'admin' });
    const user2 = createUser({ id: 2, email: 'admin2@giftmatch.vn', role: 'ADMIN' });
    expect(isAdminUser(user1)).toBeTruthy();
    expect(isAdminUser(user2)).toBeTruthy();
  });

  it('returns false when role is regular string "user"', () => {
    const user = createUser({ id: 3, email: 'user@giftmatch.vn', role: 'user' });
    expect(isAdminUser(user)).toBeFalsy();
  });

  it('returns true when role is object with id 1 or name "admin"', () => {
    const userWithId = createUser({
      id: 4,
      email: 'admin@giftmatch.vn',
      role: { id: 1, name: 'Admin' },
    });
    const userWithName = createUser({
      id: 5,
      email: 'admin2@giftmatch.vn',
      role: { id: 99, name: 'admin' },
    });
    expect(isAdminUser(userWithId)).toBeTruthy();
    expect(isAdminUser(userWithName)).toBeTruthy();
  });
});
