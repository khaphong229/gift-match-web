import { describe, expect, it } from 'vitest';
import type { AuthUser } from '../types';
import { isAdminUser } from './roleUtils';

describe('roleUtils - isAdminUser', () => {
  it('returns false when user is null or undefined', () => {
    expect(isAdminUser(null)).toBeFalsy();
    expect(isAdminUser()).toBeFalsy();
  });

  it('returns false when user has no role defined', () => {
    const user = { id: 1, email: 'test@example.com' } as AuthUser;
    expect(isAdminUser(user)).toBeFalsy();
  });

  it('returns true when role is string "admin" or "ADMIN"', () => {
    const user1 = { id: 1, email: 'admin@giftmatch.vn', role: 'admin' } as AuthUser;
    const user2 = { id: 2, email: 'admin2@giftmatch.vn', role: 'ADMIN' } as AuthUser;
    expect(isAdminUser(user1)).toBeTruthy();
    expect(isAdminUser(user2)).toBeTruthy();
  });

  it('returns false when role is regular string "user"', () => {
    const user = { id: 3, email: 'user@giftmatch.vn', role: 'user' } as AuthUser;
    expect(isAdminUser(user)).toBeFalsy();
  });

  it('returns true when role is object with id 1 or name "admin"', () => {
    const userWithId = {
      id: 4,
      email: 'admin@giftmatch.vn',
      role: { id: 1, name: 'Admin' },
    } as AuthUser;
    const userWithName = {
      id: 5,
      email: 'admin2@giftmatch.vn',
      role: { id: 99, name: 'admin' },
    } as AuthUser;
    expect(isAdminUser(userWithId)).toBeTruthy();
    expect(isAdminUser(userWithName)).toBeTruthy();
  });
});
