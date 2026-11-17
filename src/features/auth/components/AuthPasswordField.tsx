/**
 * Component ô nhập mật khẩu với nút bật/tắt hiển thị mật khẩu.
 */

/**
 * Hiển thị ô nhập mật khẩu hoặc xác nhận mật khẩu.
 *
 * @param props - Thuộc tính cấu hình ô nhập.
 * @returns Component React hiển thị ô mật khẩu.
 */
export const AuthPasswordField = (props: {
  id: string;
  name: string;
  value: string;
  placeholder: string;
  autoComplete: string;
  showPassword: boolean;
  borderClass: string;
  onChange: (value: string) => void;
  onToggleShow: () => void;
}) => (
  <div className="relative flex items-center">
    <svg
      className="pointer-events-none absolute left-3.5 text-[#6b7280] sm:left-4"
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
    <input
      id={props.id}
      name={props.name}
      autoComplete={props.autoComplete}
      suppressHydrationWarning
      type={props.showPassword ? 'text' : 'password'}
      value={props.value}
      onChange={(e) => {
        props.onChange(e.target.value);
      }}
      placeholder={props.placeholder}
      className={`h-10 w-full rounded-full border bg-white pr-10 pl-10 text-xs font-medium text-[#1c1f26] placeholder-[#8f8c85] transition-all outline-none focus:ring-3 sm:h-11 sm:pr-11 sm:pl-11 sm:text-sm ${props.borderClass}`}
    />
    <button
      type="button"
      onClick={props.onToggleShow}
      aria-label={props.showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
      className="absolute right-3.5 cursor-pointer text-[#6b7280] transition-colors hover:text-[#1c1f26] sm:right-4"
    >
      {props.showPassword ? (
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
          <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
          <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
          <line x1="2" x2="22" y1="2" y2="22" />
        </svg>
      ) : (
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
          <circle cx="12" cy="12" r="3" />
        </svg>
      )}
    </button>
  </div>
);
