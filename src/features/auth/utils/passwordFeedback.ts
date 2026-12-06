/**
 * Phản hồi tức thời cho ô xác nhận mật khẩu.
 */

/**
 * Trạng thái ô xác nhận mật khẩu: lỗi khi chưa khớp, dòng gợi ý khi đã khớp.
 *
 * @param confirmPassword - Mật khẩu xác nhận.
 * @param password - Mật khẩu đã nhập.
 * @returns `error` hoặc `helperText` cho ô xác nhận.
 */
export const resolveConfirmFeedback = (confirmPassword: string, password: string) => {
  if (confirmPassword.length === 0) {
    return {};
  }
  return confirmPassword === password
    ? { helperText: 'Mật khẩu trùng khớp' }
    : { error: 'Mật khẩu xác nhận chưa khớp' };
};
