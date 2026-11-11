/**
 * Component AuthOtpForm: Biểu mẫu nhập và xác thực mã OTP 6 số để kích hoạt tài khoản.
 */

'use client';

import { useEffect, useState } from 'react';
import { ArrowRightIcon } from '@/components/icons';
import { OtpValidation } from '@/validations/AuthValidation';

/**
 * Biểu mẫu xác thực mã OTP.
 *
 * @param props - Thuộc tính component.
 * @returns Component React hiển thị form OTP.
 */
export const AuthOtpForm = (props: {
  email: string;
  isLoading: boolean;
  activeError: string | null;
  onVerify: (otp: string) => Promise<void>;
  onResend: () => Promise<boolean>;
  onBack: () => void;
}) => {
  const [otp, setOtp] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [countdown, setCountdown] = useState(60);

  // Đếm ngược 60 giây cho nút gửi lại OTP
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

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault();
    setValidationError(null);
    setSuccessMessage(null);

    const cleanOtp = otp.trim();
    const result = OtpValidation.safeParse({ otp: cleanOtp });

    if (!result.success) {
      const firstIssue = result.error.issues[0]?.message;
      setValidationError(firstIssue ?? 'Mã OTP gồm 6 chữ số');
      return;
    }

    await props.onVerify(cleanOtp);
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

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <div className="text-center">
        <h2 className="text-2xl font-bold text-[#1c1f26]">Xác thực OTP</h2>
        <p className="mt-1 text-xs text-[#5b6170]">
          Mã xác nhận 6 số đã được gửi tới:
          <br />
          <span className="font-bold text-[#0b6b5d]">{props.email}</span>
        </p>
      </div>

      {/* Ô nhập mã OTP 6 số */}
      <div className="relative mt-2 flex justify-center">
        <input
          id="auth-otp-input"
          name="otp"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          value={otp}
          onChange={(e) => {
            const val = e.target.value.replaceAll(/\D/gu, '').slice(0, 6);
            setOtp(val);
            if (validationError) {
              setValidationError(null);
            }
          }}
          placeholder="______"
          className="h-14 w-full rounded-2xl border-2 border-[#dad6ce] bg-[#f9f8f6] text-center text-3xl font-black tracking-[0.4em] text-[#0b6b5d] transition-all outline-none focus:border-[#0b6b5d] focus:bg-white focus:ring-4 focus:ring-[#0b6b5d]/15"
        />
      </div>

      {/* Thông báo gửi lại thành công */}
      {successMessage && (
        <div className="rounded-xl bg-[#0b6b5d]/10 px-3 py-2 text-center text-xs font-semibold text-[#0b6b5d]">
          {successMessage}
        </div>
      )}

      {/* Thông báo lỗi */}
      {displayError && (
        <div
          role="alert"
          className="flex items-center justify-center gap-1.5 text-xs font-semibold text-[#c2321f]"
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

      {/* Nút gửi xác thực OTP */}
      <button
        type="submit"
        disabled={props.isLoading || otp.length < 6}
        className="mt-2 flex h-[50px] w-full cursor-pointer items-center justify-center gap-2 rounded-full border-0 bg-[#0b6b5d] text-base font-bold text-white shadow-[0_2px_8px_rgba(11,107,93,0.25)] transition-all hover:bg-[#085448] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {props.isLoading ? (
          <>
            <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
            <span>Đang xác thực...</span>
          </>
        ) : (
          <>
            <span>Xác nhận & Hoàn tất</span>
            <ArrowRightIcon size={18} />
          </>
        )}
      </button>

      {/* Gửi lại OTP & Quay lại */}
      <div className="flex flex-col items-center gap-2.5 pt-2 text-xs">
        <div className="text-[#5b6170]">
          Không nhận được mã?{' '}
          {countdown > 0 ? (
            <span className="font-semibold text-[#0b6b5d]">Gửi lại sau {countdown}s</span>
          ) : (
            <button
              type="button"
              onClick={handleResend}
              className="cursor-pointer font-bold text-[#0b6b5d] underline underline-offset-2 hover:text-[#085448]"
            >
              Gửi lại mã OTP
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={props.onBack}
          className="cursor-pointer font-semibold text-[#8f8c85] transition-colors hover:text-[#1c1f26]"
        >
          ← Quay lại chỉnh sửa thông tin
        </button>
      </div>
    </form>
  );
};
