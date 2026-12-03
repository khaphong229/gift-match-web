/**
 * Tiện ích định dạng hiển thị dữ liệu `UserItem` cho giao diện Quản lý Người dùng.
 */

import type { UserItem } from '../types';

/**
 * Xác định tên hiển thị ưu tiên từ `fullName`, ghép `firstName` + `lastName`, `email` hoặc ID.
 *
 * @param user - Bản ghi người dùng từ Backend.
 * @returns Tên hiển thị ngắn gọn, rõ ràng.
 */
export const resolveUserDisplayName = (user: UserItem): string => {
  const full = user.fullName?.trim();
  if (full && full.length > 0) {
    return full;
  }

  const combined = [user.lastName, user.firstName]
    .filter((part): part is string => typeof part === 'string' && part.trim().length > 0)
    .map((part) => part.trim())
    .join(' ');
  if (combined.length > 0) {
    return combined;
  }

  const email = user.email?.trim();
  if (email && email.length > 0) {
    return email;
  }

  return `Người dùng #${user.id}`;
};

/**
 * Tạo chuỗi chữ cái viết tắt 2 ký tự làm avatar mặc định khi không có ảnh đại diện.
 *
 * @param user - Bản ghi người dùng từ Backend.
 * @returns Chuỗi viết tắt in hoa gồm tối đa 2 ký tự.
 */
export const resolveUserInitials = (user: UserItem): string => {
  const firstChar = user.firstName?.trim()[0] ?? '';
  const lastChar = user.lastName?.trim()[0] ?? '';
  if (firstChar.length > 0 || lastChar.length > 0) {
    return `${lastChar}${firstChar}`.toUpperCase().slice(0, 2);
  }

  const displayName = resolveUserDisplayName(user);
  return displayName.slice(0, 2).toUpperCase();
};

/**
 * Định dạng mốc thời gian ISO thành chuỗi ngày giờ tiếng Việt.
 *
 * @param isoString - Chuỗi thời gian ISO 8601.
 * @returns Ngày định dạng `dd/MM/yyyy` hoặc `'—'` nếu không hợp lệ.
 */
export const formatUserDate = (isoString?: string | null): string => {
  if (!isoString) {
    return '—';
  }
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) {
    return isoString;
  }
  return parsed.toLocaleDateString('vi-VN');
};

/**
 * Định dạng giới tính sang nhãn tiếng Việt dễ đọc.
 *
 * @param gender - Giá trị giới tính lưu trên Backend.
 * @returns Nhãn giới tính tương ứng.
 */
export const formatUserGender = (gender?: string | null): string => {
  if (!gender) {
    return '—';
  }
  const normalized = gender.trim().toLowerCase();
  if (normalized === 'male') {
    return 'Nam';
  }
  if (normalized === 'female') {
    return 'Nữ';
  }
  if (normalized === 'other') {
    return 'Khác';
  }
  return gender;
};
