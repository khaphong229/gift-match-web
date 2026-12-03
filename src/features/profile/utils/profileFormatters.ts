/**
 * Tiện ích định dạng thông tin hồ sơ cá nhân để hiển thị.
 */

/**
 * Che bớt số điện thoại, chỉ giữ 4 số đầu và 3 số cuối.
 *
 * @param phone - Số điện thoại gốc.
 * @returns Chuỗi dạng `0912 ••• 678`, hoặc chuỗi rỗng khi không có số.
 */
export const maskPhone = (phone?: string | null) => {
  const digits = phone?.replaceAll(/\D/gu, '') ?? '';
  if (digits.length < 7) {
    return digits;
  }
  return `${digits.slice(0, 4)} ••• ${digits.slice(-3)}`;
};

/**
 * Định dạng thời điểm tạo tài khoản thành `tham gia M/YYYY`.
 *
 * @param isoString - Chuỗi thời gian ISO 8601.
 * @returns Nhãn ngày tham gia, hoặc chuỗi rỗng khi không hợp lệ.
 */
export const formatJoinedLabel = (isoString?: string | null) => {
  if (!isoString) {
    return '';
  }
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) {
    return '';
  }
  return `tham gia ${parsed.getMonth() + 1}/${parsed.getFullYear()}`;
};

/**
 * Đổi mã gói thành tên gói tiếng Việt.
 *
 * @param tier - Mã gói từ Backend, ví dụ `FREE`, `PRO`.
 * @returns Tên gói hiển thị.
 */
export const formatTierLabel = (tier?: string | null) =>
  !tier || tier === 'FREE' ? 'Miễn phí' : 'Premium';
