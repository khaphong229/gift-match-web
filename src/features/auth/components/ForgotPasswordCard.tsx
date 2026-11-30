/**
 * Component ForgotPasswordCard: Giao diện gửi yêu cầu khôi phục mật khẩu chuẩn GiftMatch.
 *
 * Cho phép người dùng nhập email để nhận liên kết đặt lại mật khẩu qua email.
 */

'use client';

import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useState } from 'react';
import { GigiMark, GigiMascot } from '@/components/icons';
import { Toast } from '@/components/ui/Toast';
import { authApi } from '@/features/auth/services/authApi';
import { ApiError, normalizeApiError } from '@/libs/AxiosClient';
import { ForgotPasswordValidation } from '@/validations/AuthValidation';

const isRecord = (val: unknown): val is Record<string, unknown> =>
  typeof val === 'object' && val !== null;

/**
 * Trích xuất thông điệp lỗi trả về từ máy chủ hoặc thư viện HTTP.
 *
 * @param error - Đối tượng lỗi bắt được từ catch block.
 * @returns Chuỗi mô tả lỗi thích hợp cho người dùng.
 */
const extractServerErrorMessage = (error: unknown): string => {
  if (error instanceof ApiError) {
    if (isRecord(error.details)) {
      if (typeof error.details.message === 'string') {
        return error.details.message;
      }
      const { errors } = error.details;
      if (isRecord(errors)) {
        const [firstKey] = Object.keys(errors);
        if (firstKey && typeof errors[firstKey] === 'string') {
          return errors[firstKey];
        }
      }
    }
    return error.message;
  }

  const normalized = normalizeApiError(error);
  if (isRecord(normalized.details) && isRecord(normalized.details.errors)) {
    const [firstKey] = Object.keys(normalized.details.errors);
    if (firstKey && typeof normalized.details.errors[firstKey] === 'string') {
      return normalized.details.errors[firstKey];
    }
  }

  return normalized.message === '' ? 'Không thể gửi yêu cầu đặt lại mật khẩu' : normalized.message;
};

/**
 * Biểu mẫu nhập email quên mật khẩu.
 *
 * @param props - Thuộc tính cấu hình biểu mẫu.
 * @returns Component React hiển thị form nhập email.
 */
const ForgotPasswordForm = (props: {
  isSubmitting: boolean;
  activeErrorMessage: string | null;
  successMessage: string | null;
  onSubmit: (email: string) => Promise<void>;
  onClearError: () => void;
}) => {
  const t = useTranslations('ForgotPasswordPage');
  const [email, setEmail] = useState('');

  const handleSubmit = (e: React.SyntheticEvent) => {
    e.preventDefault();
    void props.onSubmit(email);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      {/* Ô nhập Email */}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="forgot-email" className="sr-only">
          {t('input_email_label')}
        </label>
        <div className="relative flex items-center">
          <div className="pointer-events-none absolute left-4 text-[#8c94a4]">
            <svg
              className="h-5 w-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
          </div>
          <input
            id="forgot-email"
            name="email"
            type="email"
            autoComplete="email"
            value={email}
            disabled={props.isSubmitting}
            onChange={(e) => {
              setEmail(e.target.value);
              props.onClearError();
            }}
            placeholder={t('input_email_placeholder')}
            className="h-12 w-full rounded-full border border-[#dad6ce] bg-white pr-4 pl-11 text-sm text-[#1c1f26] placeholder-[#8c94a4] outline-hidden transition-all focus:border-[#0b6b5d] focus:ring-3 focus:ring-[#0b6b5d]/15 disabled:bg-neutral-100"
          />
        </div>
      </div>

      {/* Thông báo thành công */}
      {props.successMessage && (
        <output className="flex items-center justify-center gap-1.5 rounded-2xl bg-emerald-50 px-3.5 py-2.5 text-center text-xs font-semibold text-emerald-700">
          <svg
            className="h-4 w-4 shrink-0 text-emerald-600"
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
        <output className="flex items-center gap-1.5 px-3 text-xs font-semibold text-red-500">
          <svg
            className="h-4 w-4 shrink-0"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
          <span>{props.activeErrorMessage}</span>
        </output>
      )}

      {/* Nút Submit Xác nhận */}
      <button
        type="submit"
        disabled={props.isSubmitting}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-[#0b6b5d] px-4 text-sm font-bold text-white shadow-sm transition-all hover:bg-[#085448] focus:ring-3 focus:ring-[#0b6b5d]/20 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {props.isSubmitting ? (
          <>
            <svg
              className="h-4 w-4 animate-spin text-white"
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <circle
                className="opacity-25"
                cx="12"
                cy="12"
                r="10"
                stroke="currentColor"
                strokeWidth="4"
              />
              <path
                className="opacity-75"
                fill="currentColor"
                d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z"
              />
            </svg>
            <span>{t('btn_submitting')}</span>
          </>
        ) : (
          <>
            <span>{t('btn_submit')}</span>
            <svg
              className="h-4 w-4"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <line x1="5" y1="12" x2="19" y2="12" />
              <polyline points="12 5 19 12 12 19" />
            </svg>
          </>
        )}
      </button>
    </form>
  );
};

/**
 * Component thẻ Quên mật khẩu.
 *
 * @param props - Thuộc tính tùy chọn hỗ trợ ghi đè tham số trong môi trường kiểm thử.
 * @returns Component React hiển thị màn hình quên mật khẩu.
 */
export const ForgotPasswordCard = (props: { defaultEmail?: string }) => {
  const t = useTranslations('ForgotPasswordPage');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const handleFormSubmit = async (emailInput: string) => {
    setValidationError(null);
    setServerError(null);

    const rawEmail = emailInput === '' ? (props.defaultEmail ?? '') : emailInput;
    const cleanEmail = rawEmail.trim();

    const parseResult = ForgotPasswordValidation.safeParse({
      email: cleanEmail,
    });

    if (!parseResult.success) {
      const firstIssue = parseResult.error.issues[0]?.message;
      setValidationError(firstIssue ?? t('error_email_invalid'));
      return;
    }

    setIsSubmitting(true);
    try {
      await authApi.forgotPassword({
        email: cleanEmail,
      });

      const successText = t('success_message');
      setSuccessMessage(successText);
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
        {/* Header điều hướng trên cùng */}
        <header className="absolute top-0 right-0 left-0 z-20 flex items-center justify-between px-4 py-3 sm:px-6 sm:py-4 md:px-8">
          <Link
            href="/"
            className="flex items-center gap-2 text-base font-extrabold tracking-tight text-[#1c1f26] transition-opacity hover:opacity-85 sm:text-lg"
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

            {/* Thẻ Card Form Quên mật khẩu chính */}
            <div className="relative flex w-full max-w-[420px] flex-col rounded-2xl border border-[#dad6ce] bg-white px-5 py-5 shadow-[0_8px_30px_rgba(28,31,38,0.06)] sm:rounded-3xl sm:px-7 sm:py-6">
              <h2 className="mb-4 text-center text-lg font-bold text-[#1c1f26] sm:text-xl">
                {t('card_title')}
              </h2>

              <ForgotPasswordForm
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
            </div>
          </div>

          {/* Linh vật GiGi rung chuông góc dưới bên trái */}
          <aside
            aria-hidden="true"
            className="pointer-events-none absolute bottom-3 left-4 z-10 hidden md:block lg:bottom-4 lg:left-8 xl:bottom-6 xl:left-12"
          >
            <GigiMascot variant="reminder" className="h-auto w-24 drop-shadow-md sm:w-28 lg:w-36" />
          </aside>
        </section>
      </div>
    </>
  );
};
