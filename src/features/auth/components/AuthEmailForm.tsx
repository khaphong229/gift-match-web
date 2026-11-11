/**
 * Component AuthEmailForm: Biểu mẫu nhập thông tin đăng nhập hoặc đăng ký bằng email.
 */

'use client';

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { ArrowRightIcon } from '@/components/icons';
import { Link } from '@/libs/I18nNavigation';
import { LoginValidation, RegisterValidation } from '@/validations/AuthValidation';

export type AuthEmailFormData = {
  email: string;
  password: string;
  firstName?: string;
  lastName?: string;
};

/**
 * Biểu mẫu xác thực Email (Đăng nhập / Đăng ký).
 *
 * @param props - Thuộc tính component.
 * @returns Component React hiển thị form email.
 */
export const AuthEmailForm = (props: {
  isSignUp: boolean;
  isLoading: boolean;
  activeError: string | null;
  successMessage: string | null;
  onSubmit: (data: AuthEmailFormData) => Promise<void>;
  onClearError: () => void;
}) => {
  const t = useTranslations('AuthPage');

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault();
    setValidationError(null);
    props.onClearError();

    const cleanEmail = email.trim();
    const cleanPass = password.trim();

    if (props.isSignUp) {
      const cleanFirst = firstName.trim();
      const cleanLast = lastName.trim();
      const cleanConfirm = confirmPassword.trim();

      const result = RegisterValidation.safeParse({
        firstName: cleanFirst,
        lastName: cleanLast,
        email: cleanEmail,
        password: cleanPass,
        confirmPassword: cleanConfirm,
      });

      if (!result.success) {
        const firstIssue = result.error.issues[0]?.message;
        setValidationError(firstIssue ?? t('error_missing_fields'));
        return;
      }

      await props.onSubmit({
        email: cleanEmail,
        password: cleanPass,
        firstName: cleanFirst,
        lastName: cleanLast,
      });
      return;
    }

    const result = LoginValidation.safeParse({
      email: cleanEmail,
      password: cleanPass,
    });

    if (!result.success) {
      const firstIssue = result.error.issues[0]?.message;
      setValidationError(firstIssue ?? t('error_missing_fields'));
      return;
    }

    await props.onSubmit({
      email: cleanEmail,
      password: cleanPass,
    });
  };

  const displayError = validationError ?? props.activeError;

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
      {/* Nếu là Đăng ký: Nhập Họ và Tên */}
      {props.isSignUp && (
        <div className="grid grid-cols-2 gap-2.5">
          <div className="relative flex items-center">
            <input
              id="auth-last-name"
              name="lastName"
              suppressHydrationWarning
              type="text"
              value={lastName}
              onChange={(e) => {
                setLastName(e.target.value);
                if (validationError) {
                  setValidationError(null);
                }
              }}
              placeholder="Họ (vd: Nguyễn)"
              className="h-[50px] w-full rounded-2xl border border-[#dad6ce] bg-white px-4 text-sm font-medium text-[#1c1f26] placeholder-[#8f8c85] transition-all outline-none focus:border-[#0b6b5d] focus:ring-3 focus:ring-[#0b6b5d]/15"
            />
          </div>

          <div className="relative flex items-center">
            <input
              id="auth-first-name"
              name="firstName"
              suppressHydrationWarning
              type="text"
              value={firstName}
              onChange={(e) => {
                setFirstName(e.target.value);
                if (validationError) {
                  setValidationError(null);
                }
              }}
              placeholder="Tên (vd: An)"
              className="h-[50px] w-full rounded-2xl border border-[#dad6ce] bg-white px-4 text-sm font-medium text-[#1c1f26] placeholder-[#8f8c85] transition-all outline-none focus:border-[#0b6b5d] focus:ring-3 focus:ring-[#0b6b5d]/15"
            />
          </div>
        </div>
      )}

      {/* Ô nhập Email */}
      <div className="relative flex items-center">
        <svg
          className="pointer-events-none absolute left-4.5 text-[#6b7280]"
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
          <circle cx="12" cy="7" r="4" />
          <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
        </svg>
        <input
          id="auth-email"
          name="email"
          autoComplete="email"
          suppressHydrationWarning
          type="email"
          value={email}
          onChange={(e) => {
            setEmail(e.target.value);
            if (validationError) {
              setValidationError(null);
            }
            props.onClearError();
          }}
          placeholder={t('input_identifier_placeholder')}
          className="h-[50px] w-full rounded-full border border-[#dad6ce] bg-white pr-4 pl-12 text-sm font-medium text-[#1c1f26] placeholder-[#8f8c85] transition-all outline-none focus:border-[#0b6b5d] focus:ring-3 focus:ring-[#0b6b5d]/15"
        />
      </div>

      {/* Ô nhập Mật khẩu */}
      <div className="relative flex items-center">
        <svg
          className="pointer-events-none absolute left-4.5 text-[#6b7280]"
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
          <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
        <input
          id="auth-password"
          name="password"
          autoComplete={props.isSignUp ? 'new-password' : 'current-password'}
          suppressHydrationWarning
          type={showPassword ? 'text' : 'password'}
          value={password}
          onChange={(e) => {
            setPassword(e.target.value);
            if (validationError) {
              setValidationError(null);
            }
            props.onClearError();
          }}
          placeholder={t('input_password_placeholder')}
          className="h-[50px] w-full rounded-full border border-[#dad6ce] bg-white pr-12 pl-12 text-sm font-medium text-[#1c1f26] placeholder-[#8f8c85] transition-all outline-none focus:border-[#0b6b5d] focus:ring-3 focus:ring-[#0b6b5d]/15"
        />
        <button
          type="button"
          onClick={() => {
            setShowPassword(!showPassword);
          }}
          aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
          className="absolute right-4.5 cursor-pointer text-[#6b7280] transition-colors hover:text-[#1c1f26]"
        >
          {showPassword ? (
            <svg
              width="20"
              height="20"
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
              width="20"
              height="20"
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

      {/* Nếu là Đăng ký: Nhập lại Mật khẩu */}
      {props.isSignUp && (
        <div className="relative flex items-center">
          <svg
            className="pointer-events-none absolute left-4.5 text-[#6b7280]"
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
            <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
            <path d="M7 11V7a5 5 0 0 1 10 0v4" />
          </svg>
          <input
            id="auth-confirm-password"
            name="confirmPassword"
            autoComplete="new-password"
            suppressHydrationWarning
            type={showConfirmPassword ? 'text' : 'password'}
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              if (validationError) {
                setValidationError(null);
              }
              props.onClearError();
            }}
            placeholder="Xác nhận mật khẩu"
            className="h-[50px] w-full rounded-full border border-[#dad6ce] bg-white pr-12 pl-12 text-sm font-medium text-[#1c1f26] placeholder-[#8f8c85] transition-all outline-none focus:border-[#0b6b5d] focus:ring-3 focus:ring-[#0b6b5d]/15"
          />
          <button
            type="button"
            onClick={() => {
              setShowConfirmPassword(!showConfirmPassword);
            }}
            aria-label={showConfirmPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            className="absolute right-4.5 cursor-pointer text-[#6b7280] transition-colors hover:text-[#1c1f26]"
          >
            {showConfirmPassword ? (
              <svg
                width="20"
                height="20"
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
                width="20"
                height="20"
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
      )}

      {/* Hàng: Ghi nhớ đăng nhập & Quên mật khẩu (chỉ hiển thị ở sign-in) */}
      {!props.isSignUp && (
        <div className="flex items-center justify-between pt-0.5">
          <label className="inline-flex cursor-pointer items-center gap-2 select-none">
            <input
              id="auth-remember-me"
              name="rememberMe"
              suppressHydrationWarning
              type="checkbox"
              checked={rememberMe}
              onChange={(e) => {
                setRememberMe(e.target.checked);
              }}
              className="peer sr-only"
            />
            <div className="flex h-5 w-5 items-center justify-center rounded-md border border-[#dad6ce] bg-white transition-all peer-checked:border-[#0b6b5d] peer-checked:bg-[#0b6b5d]">
              <svg
                className="h-3.5 w-3.5 text-white"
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
            <span className="text-sm font-semibold text-[#1c1f26]">{t('remember_me')}</span>
          </label>

          <Link
            href="/dang-nhap"
            className="text-sm font-semibold text-[#0b6b5d] transition-colors hover:underline"
          >
            {t('forgot_password')}
          </Link>
        </div>
      )}

      {/* Thông báo thành công */}
      {props.successMessage && (
        <div className="rounded-xl bg-[#0b6b5d]/10 px-3 py-2 text-center text-xs font-semibold text-[#0b6b5d]">
          {props.successMessage}
        </div>
      )}

      {/* Thông báo lỗi */}
      {displayError && (
        <div
          role="alert"
          className="flex items-center gap-1.5 pt-0.5 text-xs font-semibold text-[#c2321f]"
        >
          <svg
            width="14"
            height="14"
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
          <span>{displayError}</span>
        </div>
      )}

      {/* Nút bấm Submit form chính */}
      <button
        type="submit"
        disabled={props.isLoading}
        className="mt-1 flex h-[50px] w-full cursor-pointer items-center justify-center gap-2 rounded-full border-0 bg-[#0b6b5d] text-base font-bold text-white shadow-[0_2px_8px_rgba(11,107,93,0.25)] transition-all hover:bg-[#085448] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
      >
        {props.isLoading ? (
          <>
            <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
            <span>{props.isSignUp ? 'Đang tạo tài khoản...' : t('btn_logging_in')}</span>
          </>
        ) : (
          <>
            <span>{props.isSignUp ? t('btn_signup') : t('btn_login')}</span>
            <ArrowRightIcon size={18} />
          </>
        )}
      </button>
    </form>
  );
};
