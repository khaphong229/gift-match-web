/**
 * Zod validation schema cho form đăng nhập và đăng ký tài khoản.
 */

import * as z from 'zod';

export type PasswordRequirement = {
  id: 'length' | 'letter' | 'number';
  label: string;
  test: (password: string) => boolean;
};

/**
 * Tiêu chí mật khẩu: tối thiểu 8 ký tự, gồm ít nhất 1 chữ cái và 1 chữ số.
 */
export const PASSWORD_REQUIREMENTS: readonly PasswordRequirement[] = [
  {
    id: 'length',
    label: 'Tối thiểu 8 ký tự',
    test: (pwd: string) => pwd.length >= 8 && pwd.length <= 64,
  },
  {
    id: 'letter',
    label: 'Ít nhất 1 chữ cái',
    test: (pwd: string) => /[A-Za-z]/u.test(pwd),
  },
  {
    id: 'number',
    label: 'Ít nhất 1 chữ số',
    test: (pwd: string) => /\d/u.test(pwd),
  },
] as const;

/**
 * Đánh giá tính hợp lệ của mật khẩu.
 *
 * @param password - Chuỗi mật khẩu người dùng đang nhập.
 * @returns Thông số kiểm tra tính hợp lệ của mật khẩu.
 */
export const evaluatePasswordStrength = (password: string) => {
  if (!password) {
    return {
      score: 0,
      status: 'empty' as const,
      label: '',
      colorClass: '',
      barWidthClass: 'w-0',
      isAllMet: false,
    };
  }

  const isLengthMet = password.length >= 8 && password.length <= 64;
  const isLetterMet = /[A-Za-z]/u.test(password);
  const isNumberMet = /\d/u.test(password);

  const isAllMet = isLengthMet && isLetterMet && isNumberMet;
  const score = (isLengthMet ? 1 : 0) + (isLetterMet ? 1 : 0) + (isNumberMet ? 1 : 0);

  return {
    score,
    status: isAllMet ? ('strong' as const) : ('weak' as const),
    label: isAllMet ? 'Hợp lệ' : 'Chưa đạt',
    colorClass: isAllMet ? 'text-[#15803D]' : 'text-[#D97706]',
    barWidthClass: isAllMet ? 'w-full bg-[#15803D]' : 'w-1/2 bg-[#D97706]',
    isAllMet,
  };
};

export const LoginValidation = z.object({
  /**
   * Địa chỉ email người dùng — bắt buộc, đúng định dạng RFC.
   */
  email: z
    .string()
    .trim()
    .min(1, { message: 'Vui lòng nhập email' })
    .pipe(z.email({ message: 'Email không đúng định dạng' })),

  /**
   * Mật khẩu đăng nhập — bắt buộc, tối thiểu 8 ký tự.
   */
  password: z
    .string()
    .min(8, { message: 'Mật khẩu phải có tối thiểu 8 ký tự' })
    .max(64, { message: 'Mật khẩu không được nhập quá 64 ký tự' }),
});

/**
 * Mật khẩu mới khi đăng ký hoặc đổi mật khẩu: 8–64 ký tự, có chữ cái và chữ số.
 */
const StrongPasswordSchema = z
  .string()
  .min(8, { message: 'Mật khẩu phải có tối thiểu 8 ký tự' })
  .max(64, { message: 'Mật khẩu không được nhập quá 64 ký tự' })
  .regex(/[A-Za-z]/u, { message: 'Mật khẩu phải chứa ít nhất 1 chữ cái' })
  .regex(/\d/u, { message: 'Mật khẩu phải chứa ít nhất 1 chữ số' });

export const RegisterValidation = z
  .object({
    fullName: z.string().trim().min(1, { message: 'Vui lòng nhập họ và tên' }),
    firstName: z.string().trim().optional(),
    lastName: z.string().trim().optional(),
    email: z
      .string()
      .trim()
      .min(1, { message: 'Vui lòng nhập email' })
      .pipe(z.email({ message: 'Email không đúng định dạng' })),
    password: StrongPasswordSchema,
    confirmPassword: z.string().min(1, { message: 'Vui lòng xác nhận mật khẩu' }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Mật khẩu xác nhận không khớp',
    path: ['confirmPassword'],
  });

export const OtpValidation = z.object({
  otp: z.string().trim().length(6, { message: 'Mã OTP gồm 6 chữ số' }),
});

export const PasswordChangeValidation = z
  .object({
    password: z.string().min(6, { message: 'Mật khẩu phải có tối thiểu 6 ký tự' }),
    confirmPassword: z.string().min(1, { message: 'Vui lòng xác nhận mật khẩu' }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Mật khẩu xác nhận không khớp',
    path: ['confirmPassword'],
  });

/**
 * Đổi mật khẩu trong trang tài khoản: cần mật khẩu hiện tại, mật khẩu mới khác mật khẩu cũ.
 */
export const AccountPasswordChangeValidation = z
  .object({
    oldPassword: z.string().min(1, { message: 'Vui lòng nhập mật khẩu hiện tại' }),
    password: StrongPasswordSchema,
    confirmPassword: z.string().min(1, { message: 'Vui lòng xác nhận mật khẩu' }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Mật khẩu xác nhận không khớp',
    path: ['confirmPassword'],
  })
  .refine((data) => data.oldPassword.length === 0 || data.password !== data.oldPassword, {
    message: 'Mật khẩu mới phải khác mật khẩu hiện tại',
    path: ['password'],
  });

export const ForgotPasswordValidation = z.object({
  email: z
    .string()
    .trim()
    .min(1, { message: 'Vui lòng nhập email' })
    .pipe(z.email({ message: 'Email không đúng định dạng' })),
});
