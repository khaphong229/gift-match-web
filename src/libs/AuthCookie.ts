/* oxlint-disable unicorn/no-document-cookie */
/**
 * Tiện ích quản lý Cookie xác thực phía client.
 *
 * Giúp đồng bộ trạng thái đăng nhập giữa Client-side Redux/localStorage
 * và Server-side Next.js Middleware/Proxy Route Guard.
 */

const AUTH_COOKIE_NAME = 'auth_token';
const SEVEN_DAYS_SECONDS = 7 * 24 * 60 * 60;

/**
 * Lưu token xác thực vào cookie trình duyệt.
 *
 * @param token - Chuỗi JWT token xác thực.
 * @param maxAge - Thời gian sống của cookie tính bằng giây (mặc định 7 ngày).
 */
export const setAuthCookie = (token: string, maxAge = SEVEN_DAYS_SECONDS): void => {
  if (typeof document === 'undefined') {
    return;
  }

  const encodedToken = encodeURIComponent(token);
  const isSecure = typeof location !== 'undefined' && location.protocol === 'https:';
  const secureFlag = isSecure ? '; Secure' : '';

  document.cookie = `${AUTH_COOKIE_NAME}=${encodedToken}; path=/; max-age=${maxAge}; SameSite=Lax${secureFlag}`;
};

/**
 * Xóa cookie xác thực khi người dùng đăng xuất.
 */
export const removeAuthCookie = (): void => {
  if (typeof document === 'undefined') {
    return;
  }

  document.cookie = `${AUTH_COOKIE_NAME}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax`;
};

/**
 * Đọc token xác thực từ cookie trình duyệt.
 *
 * @returns Chuỗi token nếu tồn tại, ngược lại trả về null.
 */
export const getAuthCookie = (): string | null => {
  if (typeof document === 'undefined') {
    return null;
  }

  const cookies = document.cookie.split(';');
  for (const cookie of cookies) {
    const trimmed = cookie.trim();
    if (trimmed.startsWith(`${AUTH_COOKIE_NAME}=`)) {
      const value = trimmed.slice(AUTH_COOKIE_NAME.length + 1);
      return decodeURIComponent(value);
    }
  }

  return null;
};
