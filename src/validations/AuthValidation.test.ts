/**
 * Bộ kiểm thử đơn vị cho schema xác thực form đăng nhập và đăng ký.
 */

import { assert, describe, expect, it } from 'vitest';
import { LoginValidation, OtpValidation, RegisterValidation } from './AuthValidation';

describe('LoginValidation schema', () => {
  describe('valid input', () => {
    it('accepts correct email and password', () => {
      const result = LoginValidation.safeParse({
        email: 'user@example.com',
        password: 'securePassword123',
      });

      expect(result.success).toBeTruthy();
    });

    it('trims whitespace around email address', () => {
      const result = LoginValidation.safeParse({
        email: '   user@example.com   ',
        password: 'securePassword123',
      });

      expect(result.success).toBeTruthy();
      assert(result.success);
      expect(result.data.email).toBe('user@example.com');
    });
  });

  describe('invalid input', () => {
    it('rejects empty email', () => {
      const result = LoginValidation.safeParse({
        email: '',
        password: 'securePassword123',
      });

      expect(result.success).toBeFalsy();
      assert(!result.success);
      expect(result.error.issues[0]?.message).toBe('Vui lòng nhập email');
    });

    it('rejects malformed email', () => {
      const result = LoginValidation.safeParse({
        email: 'invalid-email-format',
        password: 'securePassword123',
      });

      expect(result.success).toBeFalsy();
      assert(!result.success);
      expect(result.error.issues[0]?.message).toBe('Email không đúng định dạng');
    });

    it('rejects password shorter than 6 characters', () => {
      const result = LoginValidation.safeParse({
        email: 'user@example.com',
        password: '123',
      });

      expect(result.success).toBeFalsy();
      assert(!result.success);
      expect(result.error.issues[0]?.message).toBe('Mật khẩu phải từ 6 ký tự');
    });
  });
});

describe('RegisterValidation schema', () => {
  describe('valid input', () => {
    it('accepts valid registration data', () => {
      const result = RegisterValidation.safeParse({
        fullName: 'Nguyễn Văn An',
        email: 'an.nguyen@example.com',
        password: 'securePassword123',
        confirmPassword: 'securePassword123',
      });

      expect(result.success).toBeTruthy();
    });
  });

  describe('invalid input', () => {
    it('rejects mismatched password and confirmPassword', () => {
      const result = RegisterValidation.safeParse({
        fullName: 'Nguyễn Văn An',
        email: 'an.nguyen@example.com',
        password: 'securePassword123',
        confirmPassword: 'differentPassword456',
      });

      expect(result.success).toBeFalsy();
      assert(!result.success);
      expect(result.error.issues[0]?.message).toBe('Mật khẩu xác nhận không khớp');
    });

    it('rejects missing full name', () => {
      const result = RegisterValidation.safeParse({
        fullName: '   ',
        email: 'an.nguyen@example.com',
        password: 'securePassword123',
        confirmPassword: 'securePassword123',
      });

      expect(result.success).toBeFalsy();
      assert(!result.success);
      expect(result.error.issues[0]?.message).toBe('Vui lòng nhập họ và tên');
    });
  });
});

describe('OtpValidation schema', () => {
  it('accepts 6-digit OTP code', () => {
    const result = OtpValidation.safeParse({ otp: '123456' });
    expect(result.success).toBeTruthy();
  });

  it('rejects OTP code with length different from 6', () => {
    const result = OtpValidation.safeParse({ otp: '123' });
    expect(result.success).toBeFalsy();
  });
});
