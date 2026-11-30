/**
 * Component hiển thị tùy chọn ghi nhớ đăng nhập và liên kết quên mật khẩu.
 */

import { Link } from '@/libs/I18nNavigation';

/**
 * Hiển thị checkbox ghi nhớ đăng nhập và liên kết quên mật khẩu.
 *
 * @param props - Thuộc tính gồm trạng thái và nhãn i18n.
 * @returns Component React hiển thị hàng tùy chọn.
 */
export const AuthRememberForgotRow = (props: {
  rememberMe: boolean;
  rememberLabel: string;
  forgotLabel: string;
  onToggleRemember: (checked: boolean) => void;
}) => (
  <div className="flex items-center justify-between pt-0.5 text-xs sm:text-sm">
    <label className="inline-flex cursor-pointer items-center gap-1.5 select-none sm:gap-2">
      <input
        id="auth-remember-me"
        name="rememberMe"
        suppressHydrationWarning
        type="checkbox"
        checked={props.rememberMe}
        onChange={(e) => {
          props.onToggleRemember(e.target.checked);
        }}
        className="peer sr-only"
      />
      <div className="flex h-4.5 w-4.5 items-center justify-center rounded border border-[#ECE6DA] bg-white transition-all peer-checked:border-[#D95D4C] peer-checked:bg-[#D95D4C] sm:h-5 sm:w-5 sm:rounded-md">
        <svg
          className="h-3 w-3 text-white sm:h-3.5 sm:w-3.5"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="3.2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <polyline points="20 6 9 17 4 12" />
        </svg>
      </div>
      <span className="font-semibold text-[#23272D]">{props.rememberLabel}</span>
    </label>

    <Link
      href="/quen-mat-khau"
      className="font-semibold text-[#D95D4C] transition-colors hover:underline"
    >
      {props.forgotLabel}
    </Link>
  </div>
);
