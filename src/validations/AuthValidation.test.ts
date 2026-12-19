/**
 * Bộ kiểm thử đơn vị cho schema xác thực form đăng nhập và đăng ký theo chuẩn OWASP.
 */

import { assert, describe, expect, it } from 'vitest';
import {
  AccountPasswordChangeValidation,
  evaluatePasswordStrength,
  ForgotPasswordValidation,
  LoginValidation,
  OtpValidation,
  PASSWORD_REQUIREMENTS,
  PasswordChangeValidation,
  RegisterValidation,
} from './AuthValidation';

describe('LoginValidation schema', () => {
  describe('valid input', () => {
    it('accepts correct email and password with at least 8 characters', () => {
      const result = LoginValidation.safeParse({
        email: 'user@example.com',
        password: 'securePassword123!',
      });

      expect(result.success).toBeTruthy();
    });

    it('trims whitespace around email address', () => {
      const result = LoginValidation.safeParse({
        email: '   user@example.com   ',
        password: 'securePassword123!',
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
        password: 'securePassword123!',
      });

      expect(result.success).toBeFalsy();
      assert(!result.success);
      expect(result.error.issues[0]?.message).toBe('Vui lòng nhập email');
    });

    it('rejects malformed email', () => {
      const result = LoginValidation.safeParse({
        email: 'invalid-email-format',
        password: 'securePassword123!',
      });

      expect(result.success).toBeFalsy();
      assert(!result.success);
      expect(result.error.issues[0]?.message).toBe('Email không đúng định dạng');
    });

    it('rejects password shorter than 8 characters', () => {
      const result = LoginValidation.safeParse({
        email: 'user@example.com',
        password: '123',
      });

      expect(result.success).toBeFalsy();
      assert(!result.success);
      expect(result.error.issues[0]?.message).toBe('Mật khẩu phải có tối thiểu 8 ký tự');
    });
  });
});

describe('RegisterValidation schema', () => {
  describe('valid input', () => {
    it('accepts registration data satisfying password requirements', () => {
      const result = RegisterValidation.safeParse({
        fullName: 'Nguyễn Văn An',
        email: 'an.nguyen@example.com',
        password: 'password123',
        confirmPassword: 'password123',
      });

      expect(result.success).toBeTruthy();
    });
  });

  describe('invalid input', () => {
    it('rejects password shorter than 8 characters', () => {
      const result = RegisterValidation.safeParse({
        fullName: 'Nguyễn Văn An',
        email: 'an.nguyen@example.com',
        password: 'Pass1',
        confirmPassword: 'Pass1',
      });

      expect(result.success).toBeFalsy();
      assert(!result.success);
      expect(result.error.issues[0]?.message).toBe('Mật khẩu phải có tối thiểu 8 ký tự');
    });

    it('rejects password longer than 64 characters', () => {
      const password = `Pass1${'a'.repeat(60)}`;
      const result = RegisterValidation.safeParse({
        fullName: 'Nguyễn Văn An',
        email: 'an.nguyen@example.com',
        password,
        confirmPassword: password,
      });

      expect(result.success).toBeFalsy();
      assert(!result.success);
      expect(result.error.issues[0]?.message).toBe('Mật khẩu không được nhập quá 64 ký tự');
    });

    it('rejects password without letter', () => {
      const result = RegisterValidation.safeParse({
        fullName: 'Nguyễn Văn An',
        email: 'an.nguyen@example.com',
        password: '12345678',
        confirmPassword: '12345678',
      });

      expect(result.success).toBeFalsy();
      assert(!result.success);
      expect(result.error.issues[0]?.message).toBe('Mật khẩu phải chứa ít nhất 1 chữ cái');
    });

    it('rejects password without number', () => {
      const result = RegisterValidation.safeParse({
        fullName: 'Nguyễn Văn An',
        email: 'an.nguyen@example.com',
        password: 'passwordonly',
        confirmPassword: 'passwordonly',
      });

      expect(result.success).toBeFalsy();
      assert(!result.success);
      expect(result.error.issues[0]?.message).toBe('Mật khẩu phải chứa ít nhất 1 chữ số');
    });

    it('rejects mismatched password and confirmPassword', () => {
      const result = RegisterValidation.safeParse({
        fullName: 'Nguyễn Văn An',
        email: 'an.nguyen@example.com',
        password: 'password123',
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
        password: 'password123',
        confirmPassword: 'password123',
      });

      expect(result.success).toBeFalsy();
      assert(!result.success);
      expect(result.error.issues[0]?.message).toBe('Vui lòng nhập họ và tên');
    });
  });
});

describe('PASSWORD_REQUIREMENTS & evaluatePasswordStrength', () => {
  it('contains exactly 3 criteria definitions', () => {
    expect(PASSWORD_REQUIREMENTS).toHaveLength(3);
  });

  it('evaluates individual criteria correctly on sample input', () => {
    const pwd = 'Aa1';
    expect(PASSWORD_REQUIREMENTS[0]?.test(pwd)).toBeFalsy();
    expect(PASSWORD_REQUIREMENTS[1]?.test(pwd)).toBeTruthy();
    expect(PASSWORD_REQUIREMENTS[2]?.test(pwd)).toBeTruthy();
  });

  it('evaluates empty password', () => {
    const result = evaluatePasswordStrength('');
    expect(result.status).toBe('empty');
    expect(result.isAllMet).toBeFalsy();
  });

  it('evaluates weak password lacking length or number', () => {
    const result = evaluatePasswordStrength('abc');
    expect(result.status).toBe('weak');
    expect(result.label).toBe('Chưa đạt');
    expect(result.isAllMet).toBeFalsy();
  });

  it('evaluates valid password satisfying length, letter and number', () => {
    const result = evaluatePasswordStrength('password123');
    expect(result.status).toBe('strong');
    expect(result.label).toBe('Hợp lệ');
    expect(result.isAllMet).toBeTruthy();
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

describe('PasswordChangeValidation schema', () => {
  it('accepts valid password with at least 6 characters and matching confirmation', () => {
    const result = PasswordChangeValidation.safeParse({
      password: 'newPassword123',
      confirmPassword: 'newPassword123',
    });
    expect(result.success).toBeTruthy();
  });

  it('rejects password shorter than 6 characters', () => {
    const result = PasswordChangeValidation.safeParse({
      password: '12345',
      confirmPassword: '12345',
    });
    expect(result.success).toBeFalsy();
    assert(!result.success);
    expect(result.error.issues[0]?.message).toBe('Mật khẩu phải có tối thiểu 6 ký tự');
  });

  it('rejects non-matching confirmation password', () => {
    const result = PasswordChangeValidation.safeParse({
      password: 'newPassword123',
      confirmPassword: 'differentPassword123',
    });
    expect(result.success).toBeFalsy();
    assert(!result.success);
    expect(result.error.issues[0]?.message).toBe('Mật khẩu xác nhận không khớp');
  });
});

describe('ForgotPasswordValidation schema', () => {
  it('accepts valid email address', () => {
    const result = ForgotPasswordValidation.safeParse({
      email: 'user@example.com',
    });
    expect(result.success).toBeTruthy();
  });

  it('rejects empty email', () => {
    const result = ForgotPasswordValidation.safeParse({
      email: '',
    });
    expect(result.success).toBeFalsy();
    assert(!result.success);
    expect(result.error.issues[0]?.message).toBe('Vui lòng nhập email');
  });

  it('rejects invalid email format', () => {
    const result = ForgotPasswordValidation.safeParse({
      email: 'not-an-email',
    });
    expect(result.success).toBeFalsy();
    assert(!result.success);
    expect(result.error.issues[0]?.message).toBe('Email không đúng định dạng');
  });
});

describe('AccountPasswordChangeValidation schema', () => {
  const validInput = {
    oldPassword: 'oldSecret1',
    password: 'newSecret123',
    confirmPassword: 'newSecret123',
  };

  it('accepts a strong new password that differs from the current one', () => {
    expect(AccountPasswordChangeValidation.safeParse(validInput).success).toBeTruthy();
  });

  it('requires the current password', () => {
    const result = AccountPasswordChangeValidation.safeParse({ ...validInput, oldPassword: '' });

    assert(!result.success);
    expect(result.error.issues[0]?.message).toBe('Vui lòng nhập mật khẩu hiện tại');
  });

  it('rejects a new password without a digit', () => {
    const result = AccountPasswordChangeValidation.safeParse({
      ...validInput,
      password: 'newSecretOnly',
      confirmPassword: 'newSecretOnly',
    });

    assert(!result.success);
    expect(result.error.issues[0]?.message).toBe('Mật khẩu phải chứa ít nhất 1 chữ số');
  });

  it('rejects a confirmation that does not match', () => {
    const result = AccountPasswordChangeValidation.safeParse({
      ...validInput,
      confirmPassword: 'otherSecret123',
    });

    assert(!result.success);
    expect(result.error.issues[0]?.path).toStrictEqual(['confirmPassword']);
  });

  it('rejects a new password equal to the current one', () => {
    const result = AccountPasswordChangeValidation.safeParse({
      oldPassword: 'sameSecret123',
      password: 'sameSecret123',
      confirmPassword: 'sameSecret123',
    });

    assert(!result.success);
    expect(result.error.issues[0]?.message).toBe('Mật khẩu mới phải khác mật khẩu hiện tại');
  });
});
