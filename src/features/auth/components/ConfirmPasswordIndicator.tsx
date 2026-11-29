/**
 * Component hiển thị thông báo đối soát mật khẩu xác nhận thời gian thực.
 */

/**
 * Hiển thị biểu tượng và thông báo trạng thái trùng khớp của mật khẩu xác nhận.
 *
 * @param props - Thuộc tính gồm trạng thái đã nhập và trạng thái trùng khớp.
 * @returns Nhãn trạng thái trực quan với màu sắc tương ứng.
 */
export const ConfirmPasswordIndicator = (props: { isEntered: boolean; isMatch: boolean }) => {
  if (!props.isEntered) {
    return null;
  }

  if (props.isMatch) {
    return (
      <div className="flex items-center gap-1.5 pl-3 text-[11px] font-medium text-[#15803D]">
        <svg
          className="h-3 w-3 shrink-0"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <polyline points="20 6 9 17 4 12" />
        </svg>
        <span>Mật khẩu trùng khớp</span>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-1.5 pl-3 text-[11px] font-medium text-[#C83E3B]">
      <svg
        className="h-3 w-3 shrink-0"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="9" />
        <path d="M12 8v5M12 16h.01" />
      </svg>
      <span>Mật khẩu xác nhận chưa khớp</span>
    </div>
  );
};
