import { describe, expect, it } from 'vitest';
import type { AuthUser } from '@/features/auth/types';
import { buildProfilePayload, toProfileFormValues, validateProfileForm } from './profileForm';

const USER: AuthUser = {
  id: 7,
  email: 'tu@gmail.com',
  name: 'Tú Dương',
  initials: 'TD',
  coinBalance: 0,
  tier: 'FREE',
  notificationsCount: 0,
  firstName: 'Tú',
  lastName: 'Dương',
  fullName: 'Tú Dương',
  gender: 'male',
  phone: '0912345678',
  birthDate: '1995-10-25T00:00:00.000Z',
};

describe('profileForm', () => {
  describe(toProfileFormValues, () => {
    it('trims the birth date to YYYY-MM-DD', () => {
      expect(toProfileFormValues(USER).birthDate).toBe('1995-10-25');
    });

    it('uses empty strings for missing optional fields', () => {
      const values = toProfileFormValues({ ...USER, gender: null, phone: null, birthDate: null });

      expect(values).toMatchObject({ gender: '', phone: '', birthDate: '' });
    });
  });

  describe(validateProfileForm, () => {
    it('requires the first name', () => {
      const errors = validateProfileForm({ ...toProfileFormValues(USER), firstName: '  ' });

      expect(errors.firstName).toBe('Vui lòng nhập tên');
    });

    it('accepts Vietnamese phone numbers with spaces or +84', () => {
      const base = toProfileFormValues(USER);

      expect(validateProfileForm({ ...base, phone: '0912 345 678' })).toStrictEqual({});
      expect(validateProfileForm({ ...base, phone: '+84912345678' })).toStrictEqual({});
    });

    it('rejects malformed phone numbers', () => {
      const errors = validateProfileForm({ ...toProfileFormValues(USER), phone: '12345' });

      expect(errors.phone).toBe('Số điện thoại không hợp lệ');
    });
  });

  describe(buildProfilePayload, () => {
    it('returns an empty payload when nothing changes', () => {
      expect(buildProfilePayload(toProfileFormValues(USER), USER)).toStrictEqual({});
    });

    it('sends only changed fields with a normalized phone', () => {
      const payload = buildProfilePayload(
        { ...toProfileFormValues(USER), gender: 'female', phone: '0987 654 321' },
        USER,
      );

      expect(payload).toStrictEqual({ gender: 'female', phone: '0987654321' });
    });

    it('sends null to clear optional fields', () => {
      const payload = buildProfilePayload(
        { ...toProfileFormValues(USER), gender: '', phone: '', birthDate: '' },
        USER,
      );

      expect(payload).toStrictEqual({ gender: null, phone: null, birthDate: null });
    });
  });
});
