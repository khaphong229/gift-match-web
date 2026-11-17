/**
 * Zod validation schema cho form đăng nhập bằng email và mật khẩu.
 */

import * as z from 'zod';

export const LoginValidation = z.object({
  /**
   * Địa chỉ email người dùng — bắt buộc, đúng định dạng email.
   */
  email: z
    .string()
    .trim()
    .min(1, { message: 'Vui lòng nhập email' })
    .pipe(z.email({ message: 'Email không đúng định dạng' })),

  /**
   * Mật khẩu đăng nhập — bắt buộc, tối thiểu 6 ký tự.
   */
  password: z.string().min(6, { message: 'Mật khẩu phải từ 6 ký tự' }),
});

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
    password: z.string().min(6, { message: 'Mật khẩu phải từ 6 ký tự' }),
    confirmPassword: z.string().min(6, { message: 'Vui lòng xác nhận mật khẩu' }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Mật khẩu xác nhận không khớp',
    path: ['confirmPassword'],
  });

export const OtpValidation = z.object({
  otp: z.string().trim().length(6, { message: 'Mã OTP gồm 6 chữ số' }),
});
