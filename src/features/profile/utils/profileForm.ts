/**
 * Xử lý dữ liệu form chỉnh sửa hồ sơ: giá trị ban đầu, kiểm tra hợp lệ và payload PATCH /auth/me.
 */

import type { AuthUser, UpdateProfilePayload } from '@/features/auth/types';

export type ProfileFormValues = {
  firstName: string;
  lastName: string;
  fullName: string;
  gender: string;
  phone: string;
  birthDate: string;
};

export type ProfileFormErrors = Partial<Record<keyof ProfileFormValues, string>>;

export const GENDER_OPTIONS = [
  { value: '', label: 'Chưa chọn' },
  { value: 'male', label: 'Nam' },
  { value: 'female', label: 'Nữ' },
  { value: 'other', label: 'Khác' },
];

const PHONE_PATTERN = /^(0|\+84)\d{9}$/u;

const normalizePhone = (phone: string) => phone.replaceAll(/[\s.-]/gu, '');

const toDateInputValue = (value?: string | null) => value?.slice(0, 10) ?? '';

/**
 * Tạo giá trị ban đầu của form từ người dùng đang đăng nhập.
 *
 * @param user - Người dùng trong Redux store.
 * @returns Giá trị các ô nhập.
 */
export const toProfileFormValues = (user: AuthUser): ProfileFormValues => ({
  firstName: user.firstName ?? '',
  lastName: user.lastName ?? '',
  fullName: user.fullName ?? '',
  gender: user.gender ?? '',
  phone: user.phone ?? '',
  birthDate: toDateInputValue(user.birthDate),
});

/**
 * Kiểm tra các ô bắt buộc và định dạng số điện thoại.
 *
 * @param values - Giá trị form hiện tại.
 * @returns Lỗi theo từng ô, rỗng khi hợp lệ.
 */
export const validateProfileForm = (values: ProfileFormValues) => {
  const errors: ProfileFormErrors = {};
  if (values.firstName.trim().length === 0) {
    errors.firstName = 'Vui lòng nhập tên';
  }
  const phone = normalizePhone(values.phone);
  if (phone.length > 0 && !PHONE_PATTERN.test(phone)) {
    errors.phone = 'Số điện thoại không hợp lệ';
  }
  return errors;
};

/**
 * Chỉ lấy các trường đã thay đổi so với hồ sơ hiện tại. Ô tuỳ chọn để trống sẽ gửi `null` để xoá.
 *
 * @param values - Giá trị form hợp lệ.
 * @param user - Hồ sơ hiện tại.
 * @returns Payload cho PATCH /auth/me.
 */
export const buildProfilePayload = (values: ProfileFormValues, user: AuthUser) => {
  const payload: UpdateProfilePayload = {};
  const firstName = values.firstName.trim();
  const lastName = values.lastName.trim();
  const fullName = values.fullName.trim();
  const phone = normalizePhone(values.phone);

  if (firstName !== (user.firstName ?? '')) {
    payload.firstName = firstName;
  }
  if (lastName.length > 0 && lastName !== (user.lastName ?? '')) {
    payload.lastName = lastName;
  }
  if (fullName !== (user.fullName ?? '')) {
    payload.fullName = fullName;
  }
  if (values.gender !== (user.gender ?? '')) {
    payload.gender = values.gender || null;
  }
  if (phone !== (user.phone ?? '')) {
    payload.phone = phone || null;
  }
  if (values.birthDate !== toDateInputValue(user.birthDate)) {
    payload.birthDate = values.birthDate || null;
  }
  return payload;
};
