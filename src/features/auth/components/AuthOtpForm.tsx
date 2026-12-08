/**
 * Component AuthOtpForm: Biểu mẫu nhập và xác thực mã OTP 6 số.
 */

'use client';

import { useEffect, useRef, useState } from 'react';
import { AppIcon } from '@/components/icons';
import { Button, toast } from '@/components/ui';
import { OtpValidation } from '@/validations/AuthValidation';

const formatCountdown = (seconds: number): string => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

/**
 * Biểu mẫu xác thực mã OTP gồm 6 ô nhập, nút xác nhận, đếm ngược gửi lại và nút quay lại.
 *
 * @param props - Thuộc tính component gồm email, loading, error, các hàm callback verify/resend/back,
 * nhãn nút quay lại và `initialCountdown` (số giây chờ trước khi được gửi lại mã, mặc định 60).
 * @returns Component React hiển thị form OTP 6 chữ số.
 */
export const AuthOtpForm = (props: {
  email: string;
  isLoading: boolean;
  activeError: string | null;
  onVerify: (otp: string) => Promise<void>;
  onResend: () => Promise<boolean>;
  onBack: () => void;
  backLabel?: string;
  initialCountdown?: number;
}) => {
  const [digits, setDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [countdown, setCountdown] = useState(props.initialCountdown ?? 60);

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

    const fullOtp = digits.join('').trim();
    const result = OtpValidation.safeParse({ otp: fullOtp });

    if (!result.success) {
      const firstIssue = result.error.issues[0]?.message;
      toast.error(firstIssue ?? 'Mã OTP gồm 6 chữ số');
      return;
    }

    await props.onVerify(fullOtp);
  };

  const handleResend = async () => {
    if (countdown > 0) {
      return;
    }

    const ok = await props.onResend();
    if (ok) {
      setCountdown(60);
      toast.success('Đã gửi lại mã OTP mới tới email của bạn');
    }
  };

  const displayError = props.activeError;
  const isComplete = digits.every((d) => d.length === 1);

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3.5">
      {/* 6 ô nhập mã OTP */}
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
            aria-invalid={Boolean(displayError)}
            value={digit}
            onChange={(e) => {
              handleDigitChange(idx, e.target.value);
            }}
            onKeyDown={(e) => {
              handleKeyDown(idx, e);
            }}
            onPaste={handlePaste}
            placeholder="•"
            className={`h-13 w-11 rounded-xl border-2 bg-gm-canvas text-center text-xl font-bold text-gm-ink transition-colors outline-none placeholder:text-gm-ink-muted focus:border-gm-primary sm:h-15.5 sm:w-13.5 sm:text-2xl ${
              digit ? 'border-gm-primary' : 'border-gm-outline'
            } ${displayError ? 'border-gm-error!' : ''}`}
          />
        ))}
      </div>

      <Button
        type="submit"
        variant="primary"
        size="lg"
        fullWidth
        className="h-13"
        disabled={!isComplete}
        isLoading={props.isLoading}
        loadingText="Đang xác nhận..."
      >
        Xác nhận mã OTP
      </Button>

      {/* Đếm ngược hoặc nút gửi lại mã */}
      <div className="flex justify-center">
        {countdown > 0 ? (
          <p className="text-xs font-medium text-gm-ink-muted tabular-nums">
            {`Gửi lại mã sau ${formatCountdown(countdown)}`}
          </p>
        ) : (
          <Button
            variant="ghost"
            size="sm"
            leftIcon={<AppIcon name="refresh" size={15} />}
            onClick={() => {
              void handleResend();
            }}
          >
            Gửi lại mã OTP
          </Button>
        )}
      </div>

      <Button
        variant="ghost"
        size="sm"
        className="self-center text-gm-ink-secondary!"
        leftIcon={<AppIcon name="arrow-left" size={15} />}
        onClick={props.onBack}
      >
        {props.backLabel ?? 'Quay lại đổi email'}
      </Button>
    </form>
  );
};
