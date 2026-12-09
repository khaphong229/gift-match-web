/**
 * Component hiển thị tùy chọn ghi nhớ đăng nhập và liên kết quên mật khẩu.
 */

import Link from 'next/link';
import { AppIcon } from '@/components/icons';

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
  <div className="flex items-center justify-between text-xs">
    <label className="inline-flex cursor-pointer items-center gap-2 select-none">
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
      <span className="flex size-4.5 items-center justify-center rounded-md border border-gm-outline bg-gm-surface text-transparent transition-colors peer-checked:border-gm-primary peer-checked:bg-gm-primary peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-gm-primary/40">
        <AppIcon name="check" size={12} strokeWidth={3} />
      </span>
      <span className="text-gm-ink-secondary">{props.rememberLabel}</span>
    </label>

    <Link
      href="/quen-mat-khau"
      className="inline-flex min-h-9 items-center py-1.5 font-semibold text-gm-primary-ink hover:underline"
    >
      {props.forgotLabel}
    </Link>
  </div>
);
