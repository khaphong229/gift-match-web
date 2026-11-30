/**
 * Component AuthOtpForm: Biểu mẫu nhập và xác thực mã OTP 6 số khớp giao diện Auth-OTP-lg14.html.
 */

'use client';

import { useEffect, useRef, useState } from 'react';
import { OtpValidation } from '@/validations/AuthValidation';

const formatCountdown = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

/**
 * Biểu mẫu xác thực mã OTP 6 ô nhập chuẩn mẫu thiết kế Auth-OTP-lg14.
 *
 * @param props - Thuộc tính component gồm email, loading, error, các hàm callback verify/resend/back.
 * @returns Component React hiển thị form OTP 6 chữ số.
 */
export const AuthOtpForm = (props: {
  email: string;
  isLoading: boolean;
  activeError: string | null;
  onVerify: (otp: string) => Promise<void>;
  onResend: () => Promise<boolean>;
  onBack: () => void;
}) => {
  const [digits, setDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(60);

  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Đếm ngược thời gian cho phép gửi lại OTP
  useEffect(() => {
    const timer =
      countdown > 0
        ? setTimeout(() => {
            setCountdown((prev) => prev - 1);
          }, 1000)
        : null;

    return () => {
      if (timer !== null) {
        clearTimeout(timer);
      }
    };
  }, [countdown]);

  const handleDigitChange = (index: number, value: string) => {
    if (validationError) {
      setValidationError(null);
    }

    // Nếu người dùng dán hoặc nhập chuỗi nhiều ký tự
    const cleanNumeric = value.replaceAll(/\D/gu, '');
    if (cleanNumeric.length > 1) {
      const newDigits = [...digits];
      for (let i = 0; i < 6; i += 1) {
        newDigits[i] = cleanNumeric[i] ?? '';
      }
      setDigits(newDigits);
      const nextIdx = Math.min(cleanNumeric.length, 5);
      inputRefs.current[nextIdx]?.focus();
      return;
    }

    const singleDigit = cleanNumeric.slice(-1);
    const newDigits = [...digits];
    newDigits[index] = singleDigit;
    setDigits(newDigits);

    if (singleDigit && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData('text').replaceAll(/\D/gu, '').slice(0, 6);
    if (!pasted) {
      return;
    }

    const newDigits = [...digits];
    for (let i = 0; i < 6; i += 1) {
      newDigits[i] = pasted[i] ?? '';
    }
    setDigits(newDigits);
    const focusIdx = Math.min(pasted.length, 5);
    inputRefs.current[focusIdx]?.focus();
  };

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault();
    setValidationError(null);
    setSuccessMessage(null);

    const fullOtp = digits.join('').trim();
    const result = OtpValidation.safeParse({ otp: fullOtp });

    if (!result.success) {
      const firstIssue = result.error.issues[0]?.message;
      setValidationError(firstIssue ?? 'Mã OTP gồm 6 chữ số');
      return;
    }

    await props.onVerify(fullOtp);
  };

  const handleResend = async () => {
    if (countdown > 0) {
      return;
    }
    setValidationError(null);
    setSuccessMessage(null);

    const ok = await props.onResend();
    if (ok) {
      setCountdown(60);
      setSuccessMessage('Đã gửi lại mã OTP mới tới email của bạn!');
    }
  };

  const displayError = validationError ?? props.activeError;
  const isComplete = digits.every((d) => d.length === 1);

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3.5 sm:gap-4">
      {/* Thông báo lỗi chuẩn Auth-OTP-Error-yox6.html */}
      {displayError && (
        <div
          role="alert"
          className="flex items-center justify-center gap-2 rounded-xl border border-[#C83E3B] bg-[#FEF2F2] px-3.5 py-2 text-xs font-bold text-[#C83E3B] sm:text-sm"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="shrink-0"
          >
            <circle cx="12" cy="12" r="9" />
            <path d="M12 8v5M12 16h.01" />
          </svg>
          <span>{displayError}</span>
        </div>
      )}

      {/* Thông báo gửi lại thành công */}
      {successMessage && (
        <div className="flex items-center justify-center gap-2 rounded-xl border border-[#ECE6DA] bg-[#ECFDF5] px-3.5 py-2 text-xs font-bold text-[#15803D] sm:text-sm">
          <span>{successMessage}</span>
        </div>
      )}

      {/* 6 ô nhập mã OTP riêng biệt chuẩn Auth-OTP-lg14.html */}
      <div className="flex items-center justify-center gap-2 sm:gap-2.5">
        {digits.map((digit, idx) => (
          <input
            key={`otp-digit-${idx}`}
            ref={(el) => {
              inputRefs.current[idx] = el;
            }}
            type="text"
            inputMode="numeric"
            autoComplete={idx === 0 ? 'one-time-code' : 'off'}
            maxLength={1}
            aria-label={`Chữ số ${idx + 1}`}
            value={digit}
            onChange={(e) => {
              handleDigitChange(idx, e.target.value);
            }}
            onKeyDown={(e) => {
              handleKeyDown(idx, e);
            }}
            onPaste={handlePaste}
            className={`h-12 w-11 rounded-xl border bg-white text-center text-xl font-bold text-[#23272D] shadow-[0_1px_2px_rgba(28,31,38,0.06),0_4px_14px_rgba(28,31,38,0.06)] transition-all outline-none focus:-translate-y-1 focus:border-[#EF6B5B] focus:ring-3 focus:ring-[#FDE8E1] sm:h-15 sm:w-13 sm:rounded-2xl sm:text-2xl ${
              displayError ? 'border-[#C83E3B] shadow-[0_0_0_2px_#C83E3B]' : 'border-[#ECE6DA]'
            }`}
          />
        ))}
      </div>

      {/* Hàng đếm ngược gửi lại chuẩn Auth-OTP-lg14.html */}
      <div className="flex items-center justify-center">
        {countdown > 0 ? (
          <div className="inline-flex items-center gap-2 rounded-full border border-[#ECE6DA] bg-white px-3.5 py-1.5 text-xs font-bold text-[#23272D] shadow-xs sm:text-sm">
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className="shrink-0 text-[#7D828A]"
            >
              <circle cx="12" cy="12" r="9" />
              <path d="M12 7v5l3 2" />
            </svg>
            <span>Gửi lại sau {formatCountdown(countdown)}</span>
          </div>
        ) : (
          <button
            type="button"
            onClick={handleResend}
            className="inline-flex cursor-pointer items-center gap-2 rounded-full border border-[#EF6B5B] bg-[#FDE8E1] px-4 py-1.5 text-xs font-bold text-[#D95D4C] shadow-xs transition-colors hover:bg-[#EF6B5B] hover:text-white sm:text-sm"
          >
            <svg
              width="15"
              height="15"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className="shrink-0"
            >
              <path d="M21 12a9 9 0 0 1-15.5 6.3L3 16" />
              <path d="M3 12a9 9 0 0 1 15.5-6.3L21 8" />
              <path d="M21 3v5h-5M3 21v-5h5" />
            </svg>
            <span>Gửi lại mã OTP</span>
          </button>
        )}
      </div>

      {/* Nút bấm Xác nhận form OTP */}
      <button
        type="submit"
        disabled={props.isLoading || !isComplete}
        className="mt-1 flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[#ECE6DA] bg-[#EF6B5B] text-base font-bold text-white shadow-[0_1px_2px_rgba(28,31,38,0.06),0_4px_14px_rgba(28,31,38,0.06)] transition-all hover:bg-[#D95D4C] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 sm:h-12 sm:text-lg"
      >
        {props.isLoading ? (
          <>
            <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
            <span>Đang xác nhận...</span>
          </>
        ) : (
          <span>Xác nhận</span>
        )}
      </button>

      {/* Hộp ghi chú hướng dẫn chuẩn Auth-OTP-lg14.html */}
      <div className="rounded-2xl bg-[#F3EFE6] p-3 sm:p-3.5">
        <ul className="list-disc pl-4 text-[11px] leading-relaxed font-semibold text-[#23272D] sm:text-xs">
          <li>Không thấy mã? Kiểm tra hộp thư rác hoặc chờ hết thời gian để gửi lại.</li>
          <li>Sai quá 5 lần, bạn cần đợi 15 phút để nhập lại.</li>
        </ul>
      </div>
    </form>
  );
};
