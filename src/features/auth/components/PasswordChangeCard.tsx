/**
 * Component PasswordChangeCard: Giao diện đặt lại mật khẩu mới khớp chuẩn thiết kế GiftMatch.
 *
 * Đọc hash và expires từ query params, xác thực mật khẩu và gọi API /auth/reset/password.
 */

'use client';

import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { GigiMark, GigiMascot } from '@/components/icons';
import { Toast } from '@/components/ui/Toast';
import { authApi } from '@/features/auth/services/authApi';
import { ApiError, normalizeApiError } from '@/libs/AxiosClient';
import { PasswordChangeValidation } from '@/validations/AuthValidation';
import { AuthPasswordField } from './AuthPasswordField';
import { ConfirmPasswordIndicator } from './ConfirmPasswordIndicator';

const isRecord = (val: unknown): val is Record<string, unknown> =>
  typeof val === 'object' && val !== null;

/**
 * Xác định kiểu viền cho ô xác nhận mật khẩu.
 *
 * @param isEntered - Trạng thái đã nhập ô xác nhận.
 * @param isMatch - Trạng thái trùng khớp với mật khẩu mới.
 * @returns Chuỗi class CSS tương ứng.
 */
const resolveConfirmBorderClass = (isEntered: boolean, isMatch: boolean): string => {
  if (isEntered && !isMatch) {
    return 'border-red-500 focus:border-red-500 focus:ring-red-500/15';
  }
  return 'border-[#dad6ce] focus:border-[#0b6b5d] focus:ring-[#0b6b5d]/15';
};

/**
 * Xác định kiểu viền cho ô mật khẩu mới.
 *
 * @param pwdLength - Độ dài mật khẩu hiện tại.
 * @returns Chuỗi class CSS tương ứng.
 */
const resolvePasswordBorderClass = (pwdLength: number): string => {
  if (pwdLength > 0 && pwdLength < 6) {
    return 'border-red-500 focus:border-red-500 focus:ring-red-500/15';
  }
  return 'border-[#dad6ce] focus:border-[#0b6b5d] focus:ring-[#0b6b5d]/15';
};

/**
 * Bóc tách chuỗi thông báo lỗi trả về từ server (hỗ trợ cả NestJS format với trường errors).
 *
 * @param error - Đối tượng lỗi bắt được từ API request.
 * @returns Thông điệp lỗi dễ hiểu cho người dùng.
 */
const extractServerErrorMessage = (error: unknown): string => {
  if (error instanceof ApiError) {
    if (isRecord(error.details)) {
      const { errors } = error.details;
      if (typeof errors === 'string' && errors.trim().length > 0) {
        return errors;
      }
      if (isRecord(errors)) {
        const [firstValue] = Object.values(errors);
        if (typeof firstValue === 'string' && firstValue.trim().length > 0) {
          return firstValue;
        }
      }
    }
    return error.message;
  }

  const normalized = normalizeApiError(error);
  if (isRecord(normalized.details) && isRecord(normalized.details.errors)) {
    const [firstValue] = Object.values(normalized.details.errors);
    if (typeof firstValue === 'string' && firstValue.trim().length > 0) {
      return firstValue;
    }
  }

  return normalized.message || 'Đặt lại mật khẩu thất bại';
};

/**
 * Kiểm tra tính hợp lệ của liên kết từ URL query parameters.
 *
 * @param hash - Mã hash xác thực khôi phục mật khẩu.
 * @param expires - Thời điểm hết hạn dạng Unix timestamp.
 * @param currentTime - Thời điểm hiện tại để kiểm tra tính hợp lệ.
 * @returns Mã lỗi nếu không hợp lệ, hoặc null nếu hợp lệ.
 */
const resolveUrlErrorCode = (
  hash: string,
  expires: string | null,
  currentTime: number,
): 'invalid' | 'expired' | null => {
  if (!hash || hash.trim().length === 0) {
    return 'invalid';
  }
  if (expires !== null && expires.trim().length > 0) {
    const expiresTimestamp = Number(expires);
    if (!Number.isNaN(expiresTimestamp) && currentTime > expiresTimestamp) {
      return 'expired';
    }
  }
  return null;
};

/**
 * Thẻ hiển thị lỗi liên kết không hợp lệ hoặc đã hết hạn.
 *
 * @param props - Thuộc tính component gồm thông điệp lỗi và nhãn nút quay lại.
 * @returns Component React hiển thị thông báo lỗi liên kết.
 */
const InvalidLinkNotice = (props: { errorMessage: string; backLabel: string }) => (
  <div className="flex flex-col gap-4 text-center">
    <div
      role="alert"
      className="flex flex-col items-center gap-2 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-600"
    >
      <svg
        className="h-7 w-7 text-red-500"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <circle cx="12" cy="12" r="10" />
        <line x1="12" y1="8" x2="12" y2="12" />
        <line x1="12" y1="16" x2="12.01" y2="16" />
      </svg>
      <span className="leading-snug">{props.errorMessage}</span>
    </div>

    <Link
      href="/dang-nhap"
      className="flex h-10 w-full items-center justify-center rounded-full bg-[#0b6b5d] text-xs font-bold text-white transition-all hover:bg-[#085448] sm:h-11 sm:text-sm"
    >
      {props.backLabel}
    </Link>
  </div>
);

/**
 * Biểu mẫu nhập mật khẩu mới và xác nhận mật khẩu.
 *
 * @param props - Thuộc tính cấu hình biểu mẫu.
 * @returns Component React biểu mẫu nhập mật khẩu.
 */
const PasswordResetForm = (props: {
  isSubmitting: boolean;
  activeErrorMessage: string | null;
  successMessage: string | null;
  onSubmit: (password: string, confirmPassword: string) => Promise<void>;
  onClearError: () => void;
}) => {
  const t = useTranslations('PasswordChangePage');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const isConfirmEntered = confirmPassword.length > 0;
  const isConfirmMatch = isConfirmEntered && confirmPassword === password;

  const handleSubmit = (e: React.SyntheticEvent) => {
    e.preventDefault();
    void props.onSubmit(password, confirmPassword);
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
      {/* Ô nhập Mật khẩu mới */}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="new-password" className="px-1 text-xs font-bold text-[#1c1f26]">
          {t('input_password_label')}
        </label>
        <AuthPasswordField
          id="new-password"
          name="password"
          autoComplete="new-password"
          showPassword={showPassword}
          value={password}
          onChange={(val) => {
            setPassword(val);
            props.onClearError();
          }}
          onToggleShow={() => {
            setShowPassword(!showPassword);
          }}
          placeholder={t('input_password_placeholder')}
          borderClass={resolvePasswordBorderClass(password.length)}
        />
        {password.length > 0 && password.length < 6 && (
          <p className="px-3 text-[11px] leading-tight text-red-500">{t('error_password_min')}</p>
        )}
      </div>

      {/* Ô nhập Xác nhận mật khẩu */}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="confirm-password" className="px-1 text-xs font-bold text-[#1c1f26]">
          {t('input_confirm_password_label')}
        </label>
        <AuthPasswordField
          id="confirm-password"
          name="confirmPassword"
          autoComplete="new-password"
          showPassword={showConfirmPassword}
          value={confirmPassword}
          onChange={(val) => {
            setConfirmPassword(val);
            props.onClearError();
          }}
          onToggleShow={() => {
            setShowConfirmPassword(!showConfirmPassword);
          }}
          placeholder={t('input_confirm_password_placeholder')}
          borderClass={resolveConfirmBorderClass(isConfirmEntered, isConfirmMatch)}
        />
        <ConfirmPasswordIndicator isEntered={isConfirmEntered} isMatch={isConfirmMatch} />
      </div>

      {/* Thông báo thành công */}
      {props.successMessage && (
        <output className="flex items-center justify-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-center text-xs font-bold text-emerald-700">
          <svg
            className="h-4 w-4 text-emerald-600"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
          <span>{props.successMessage}</span>
        </output>
      )}

      {/* Thông báo lỗi validation hoặc server trả về */}
      {props.activeErrorMessage && !props.successMessage && (
        <div
          role="alert"
          className="flex items-center gap-1.5 rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-600"
        >
          <svg
            className="h-4 w-4 shrink-0 text-red-500"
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
          <span>{props.activeErrorMessage}</span>
        </div>
      )}

      {/* Nút bấm Submit */}
      <button
        type="submit"
        disabled={props.isSubmitting || Boolean(props.successMessage)}
        className="mt-2 flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-full border-0 bg-[#0b6b5d] text-sm font-bold text-white transition-all hover:bg-[#085448] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 sm:h-11 sm:text-base"
      >
        {props.isSubmitting ? (
          <>
            <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent sm:h-4 sm:w-4" />
            <span>{t('btn_submitting')}</span>
          </>
        ) : (
          <span>{t('btn_submit')}</span>
        )}
      </button>
    </form>
  );
};

/**
 * Component thẻ đổi mật khẩu.
 *
 * @param props - Thuộc tính tùy chọn hỗ trợ ghi đè tham số trong môi trường kiểm thử.
 * @returns Component React hiển thị form đổi mật khẩu.
 */
export const PasswordChangeCard = (props: {
  defaultHash?: string;
  defaultExpires?: string;
  currentTime?: number;
}) => {
  const t = useTranslations('PasswordChangePage');
  const router = useRouter();
  const searchParams = useSearchParams();

  const [initialTime, setInitialTime] = useState(() => Date.now());
  void setInitialTime;
  const currentTime = props.currentTime ?? initialTime;

  const hash = props.defaultHash ?? searchParams?.get('hash') ?? '';
  const expires = props.defaultExpires ?? searchParams?.get('expires') ?? null;

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const urlErrorCode = resolveUrlErrorCode(hash, expires, currentTime);
  let urlError: string | null = null;
  if (urlErrorCode === 'invalid') {
    urlError = t('error_invalid_link');
  } else if (urlErrorCode === 'expired') {
    urlError = t('error_expired_link');
  }

  const handleFormSubmit = async (newPasswordInput: string, confirmPasswordInput: string) => {
    setValidationError(null);
    setServerError(null);

    const cleanPassword = newPasswordInput.trim();
    const cleanConfirm = confirmPasswordInput.trim();

    const parseResult = PasswordChangeValidation.safeParse({
      password: cleanPassword,
      confirmPassword: cleanConfirm,
    });

    if (!parseResult.success) {
      const firstIssue = parseResult.error.issues[0]?.message;
      setValidationError(firstIssue ?? t('error_password_mismatch'));
      return;
    }

    setIsSubmitting(true);
    try {
      await authApi.resetPassword({
        password: cleanPassword,
        hash: hash.trim(),
      });

      const successText = t('success_message');
      setSuccessMessage(successText);

      // Chuyển hướng về trang /dang-nhap sau 2 giây theo yêu cầu
      setTimeout(() => {
        router.push('/dang-nhap');
      }, 2000);
    } catch (error) {
      const errMsg = extractServerErrorMessage(error);
      setServerError(errMsg);
    } finally {
      setIsSubmitting(false);
    }
  };

  const activeErrorMessage = validationError ?? serverError;

  return (
    <>
      {/* Toast thông báo thành công */}
      <Toast
        isOpen={Boolean(successMessage)}
        variant="success"
        title="Thành công"
        message={successMessage ?? ''}
        onClose={() => {
          setSuccessMessage(null);
        }}
      />

      <div className="relative flex min-h-dvh w-full flex-col items-center justify-center overflow-x-hidden bg-gradient-to-b from-[#eef2f1] via-[#f3f1ec] to-[#f7f5f0] font-sans text-[#1c1f26]">
        {/* Hình nền họa tiết lễ hội */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 h-full w-full bg-[url('/assets/auth-bg.svg')] bg-cover bg-bottom bg-no-repeat"
        />

        {/* Thanh Header đầu trang */}
        <header className="absolute top-0 right-0 left-0 z-20 mx-auto flex w-full max-w-[1440px] items-center justify-between px-4 py-3 sm:px-8 sm:py-4 lg:px-12">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xl font-bold tracking-tight text-[#1c1f26] no-underline transition-opacity hover:opacity-90 sm:gap-2.5 sm:text-2xl"
          >
            <GigiMark size={32} />
            <span>
              Gift
              <span className="text-[#0b6b5d]">Match</span>
            </span>
          </Link>

          <Link
            href="/dang-nhap"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#dad6ce] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1c1f26] shadow-2xs transition-all hover:border-[#1c1f26] hover:bg-neutral-50 sm:px-4 sm:py-2 sm:text-sm"
          >
            <svg
              className="h-3.5 w-3.5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="19" y1="12" x2="5" y2="12" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
            <span>{t('btn_back')}</span>
          </Link>
        </header>

        {/* Khu vực nội dung trung tâm */}
        <section className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-1 flex-col items-center justify-center px-4 pt-14 pb-4 sm:pt-16 sm:pb-6 md:py-6">
          <div className="relative flex w-full flex-col items-center gap-3 sm:gap-4 md:gap-4.5">
            {/* Tiêu đề & Huy hiệu Ting ting! */}
            <div className="relative flex flex-col items-center gap-1 text-center sm:gap-1.5">
              <div
                aria-hidden="true"
                className="absolute -top-1 -left-20 hidden rounded-[18px_18px_18px_4px] border border-[#dad6ce] bg-[#f2b544] px-3 py-1 text-xs font-bold text-[#1c1f26] shadow-xs md:block lg:-left-24 lg:text-sm"
              >
                {t('badge_welcome')}
              </div>

              <div className="text-[10px] font-bold tracking-[0.08em] text-[#0b6b5d] uppercase sm:text-xs sm:tracking-[0.1em]">
                {t('eyebrow')}
              </div>

              <h1 className="text-xl font-bold tracking-tight whitespace-pre-line text-[#1c1f26] sm:text-2xl sm:leading-snug md:text-3xl">
                {t('title')}
              </h1>

              <div className="max-w-[480px] text-[11px] font-medium text-[#5b6170] sm:text-xs">
                {t('subtitle')}
              </div>
            </div>

            {/* Thẻ Card Form đổi mật khẩu chính */}
            <div className="relative flex w-full max-w-[420px] flex-col rounded-2xl border border-[#dad6ce] bg-white px-5 py-5 shadow-[0_8px_30px_rgba(28,31,38,0.06)] sm:rounded-3xl sm:px-7 sm:py-6">
              <h2 className="mb-4 text-center text-lg font-bold text-[#1c1f26] sm:text-xl">
                {t('card_title')}
              </h2>

              {urlError ? (
                <InvalidLinkNotice errorMessage={urlError} backLabel={t('btn_back')} />
              ) : (
                <PasswordResetForm
                  isSubmitting={isSubmitting}
                  activeErrorMessage={activeErrorMessage}
                  successMessage={successMessage}
                  onSubmit={handleFormSubmit}
                  onClearError={() => {
                    if (validationError) {
                      setValidationError(null);
                    }
                    if (serverError) {
                      setServerError(null);
                    }
                  }}
                />
              )}
            </div>
          </div>

          {/* Linh vật GiGi góc dưới bên trái */}
          <aside
            aria-hidden="true"
            className="pointer-events-none absolute bottom-3 left-4 z-10 hidden md:block lg:bottom-4 lg:left-8 xl:bottom-6 xl:left-12"
          >
            <GigiMascot variant="default" className="h-auto w-24 drop-shadow-md sm:w-28 lg:w-36" />
          </aside>
        </section>
      </div>
    </>
  );
};
