/**
 * Tiện ích định dạng thông tin hồ sơ cá nhân để hiển thị.
 */

/**
 * Đổi mã gói thành tên gói tiếng Việt.
 *
 * @param tier - Mã gói từ Backend, ví dụ `FREE`, `PLUS`, `PRO`.
 * @returns Tên gói hiển thị.
 */
export const formatTierLabel = (tier?: string | null): string => {
  const normalized = tier?.trim().toUpperCase();
  if (normalized === 'PLUS') {
    return 'Plus';
  }
  if (normalized === 'PRO') {
    return 'Pro';
  }
  if (!normalized || normalized === 'FREE') {
    return 'Miễn phí';
  }
  return normalized;
};
