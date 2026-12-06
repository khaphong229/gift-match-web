/**
 * Đọc thông báo lỗi dễ hiểu từ lỗi API xác thực (quên mật khẩu, đặt lại mật khẩu).
 */

import { normalizeApiError } from '@/libs/AxiosClient';

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const toMessage = (value: unknown) =>
  typeof value === 'string' && value.trim().length > 0 ? value : undefined;

/**
 * Lấy thông báo trong `details` của backend: ưu tiên `message`, rồi `errors` dạng chuỗi
 * hoặc giá trị đầu tiên của `errors` dạng object (định dạng lỗi validation của NestJS).
 *
 * @param details - Trường `details` của lỗi API.
 * @returns Thông báo tìm được, hoặc `undefined`.
 */
const readDetailsMessage = (details: unknown) => {
  const record = isRecord(details) ? details : {};
  const { errors } = record;
  return (
    toMessage(record.message) ??
    toMessage(errors) ??
    (isRecord(errors) ? Object.values(errors).map(toMessage).find(Boolean) : undefined)
  );
};

/**
 * Đổi lỗi bắt được khi gọi API xác thực thành câu thông báo cho người dùng.
 *
 * @param error - Lỗi bắt được trong `catch`.
 * @param fallback - Câu dùng khi lỗi không có thông báo nào.
 * @returns Thông báo lỗi hiển thị trên form.
 */
export const getAuthErrorMessage = (error: unknown, fallback: string) => {
  const apiError = normalizeApiError(error);
  return readDetailsMessage(apiError.details) ?? toMessage(apiError.message) ?? fallback;
};
