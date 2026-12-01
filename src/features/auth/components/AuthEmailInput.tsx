/**
 * Component ô nhập email với kiểm tra định dạng thời gian thực.
 */

/**
 * Hiển thị ô nhập email kèm thông báo lỗi thời gian thực.
 *
 * @param props - Thuộc tính ô nhập email.
 * @returns Component React hiển thị ô nhập email.
 */
export const AuthEmailInput = (props: {
  email: string;
  emailError: string | null;
  emailTouched: boolean;
  onChange: (e: React.ChangeEvent<HTMLInputElement>) => void;
  onBlur: () => void;
  placeholder: string;
}) => {
  const isInvalid = Boolean(props.emailError && props.emailTouched);

  return (
    <div className="flex flex-col gap-1">
      <div className="relative flex items-center">
        <svg
          className="pointer-events-none absolute left-3.5 text-[#7d828a] sm:left-4"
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
          <rect x="3" y="5" width="18" height="14" rx="2" />
          <path d="m3 7 9 6 9-6" />
        </svg>
        <input
          id="auth-email"
          name="email"
          autoComplete="email"
          suppressHydrationWarning
          type="email"
          value={props.email}
          onChange={props.onChange}
          onBlur={props.onBlur}
          placeholder={props.placeholder}
          className={`h-10 w-full rounded-full border bg-white pr-4 pl-10 text-xs font-medium text-[#23272D] placeholder-[#7D828A] transition-all outline-none focus:ring-3 sm:h-11 sm:pl-11 sm:text-sm ${
            isInvalid
              ? 'border-[#C83E3B] focus:border-[#C83E3B] focus:ring-[#C83E3B]/15'
              : 'border-[#ECE6DA] focus:border-[#EF6B5B] focus:ring-[#EF6B5B]/15'
          }`}
        />
      </div>
      {isInvalid && (
        <div className="flex items-center gap-1.5 pl-3 text-[11px] font-medium text-[#C83E3B]">
          <svg
            width="12"
            height="12"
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
          <span>{props.emailError}</span>
        </div>
      )}
    </div>
  );
};
