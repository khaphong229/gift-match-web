/**
 * Component AuthEmailForm: Biểu mẫu nhập thông tin đăng nhập hoặc đăng ký bằng email.
 */

'use client';

import { useTranslations } from 'next-intl';
import { useRef, useState } from 'react';
import {
  evaluatePasswordStrength,
  LoginValidation,
  RegisterValidation,
} from '@/validations/AuthValidation';
import { isValidReferralCode } from '@/validations/ReferralValidation';
import { AuthEmailInput } from './AuthEmailInput';
import { AuthPasswordField } from './AuthPasswordField';
import { AuthRememberForgotRow } from './AuthRememberForgotRow';
import { ConfirmPasswordIndicator } from './ConfirmPasswordIndicator';

export type AuthEmailFormData = {
  email: string;
  password: string;
  fullName?: string;
  firstName?: string;
  lastName?: string;
  referralCode?: string;
};

const resolveConfirmBorderClass = (isEntered: boolean, isMatch: boolean) => {
  if (isEntered && !isMatch) {
    return 'border-[#C83E3B] focus:border-[#C83E3B] focus:ring-[#C83E3B]/15';
  }
  return 'border-[#ECE6DA] focus:border-[#EF6B5B] focus:ring-[#EF6B5B]/15';
};

const resolvePasswordBorderClass = (isSignUp: boolean, pwdLength: number, isAllMet: boolean) => {
  if (isSignUp && pwdLength > 0 && !isAllMet) {
    return 'border-[#C83E3B] focus:border-[#C83E3B] focus:ring-[#C83E3B]/15';
  }
  return 'border-[#ECE6DA] focus:border-[#EF6B5B] focus:ring-[#EF6B5B]/15';
};

/**
 * Biểu mẫu xác thực Email (Đăng nhập / Đăng ký) tích hợp kiểm tra thời gian thực theo chuẩn OWASP.
 *
 * @param props - Thuộc tính component.
 * @returns Component React hiển thị form email.
 */
export const AuthEmailForm = (props: {
  isSignUp: boolean;
  isLoading: boolean;
  activeError: string | null;
  successMessage: string | null;
  initialReferralCode?: string;
  onSubmit: (data: AuthEmailFormData) => Promise<void>;
  onClearError: () => void;
}) => {
  const t = useTranslations('AuthPage');

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [emailTouched, setEmailTouched] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [referralCode, setReferralCode] = useState(props.initialReferralCode ?? '');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [validationError, setValidationError] = useState<string | null>(null);

  const emailDebounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const passwordStrength = evaluatePasswordStrength(password);
  const isConfirmEntered = confirmPassword.length > 0;
  const isConfirmMatch = isConfirmEntered && confirmPassword === password;

  const isSubmitDisabled = props.isLoading;

  const handleEmailChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { value } = e.target;
    setEmail(value);
    if (validationError) {
      setValidationError(null);
    }
    props.onClearError();

    if (emailDebounceTimerRef.current) {
      clearTimeout(emailDebounceTimerRef.current);
    }

    if (!value.trim()) {
      setEmailError(emailTouched ? 'Vui lòng nhập email' : null);
      return;
    }

    emailDebounceTimerRef.current = setTimeout(() => {
      const clean = value.trim();
      const result = LoginValidation.shape.email.safeParse(clean);
      if (result.success) {
        setEmailError(null);
      } else {
        setEmailError(result.error.issues[0]?.message ?? 'Email không đúng định dạng');
      }
    }, 400);
  };

  const handleEmailBlur = () => {
    setEmailTouched(true);
    if (emailDebounceTimerRef.current) {
      clearTimeout(emailDebounceTimerRef.current);
    }
    const clean = email.trim();
    if (!clean) {
      setEmailError('Vui lòng nhập email');
      return;
    }
    const result = LoginValidation.shape.email.safeParse(clean);
    if (result.success) {
      setEmailError(null);
    } else {
      setEmailError(result.error.issues[0]?.message ?? 'Email không đúng định dạng');
    }
  };

  const submitSignUp = async (cleanEmail: string, cleanPass: string) => {
    const cleanFullName = fullName.trim();
    const cleanConfirm = confirmPassword.trim();
    const cleanReferralCode = referralCode.trim().toUpperCase();

    if (cleanReferralCode.length > 0 && !isValidReferralCode(cleanReferralCode)) {
      setValidationError('Mã giới thiệu gồm 4–32 ký tự chữ, số, dấu gạch ngang hoặc gạch dưới');
      return;
    }

    const result = RegisterValidation.safeParse({
      fullName: cleanFullName,
      email: cleanEmail,
      password: cleanPass,
      confirmPassword: cleanConfirm,
    });

    if (result.success) {
      await props.onSubmit({
        email: cleanEmail,
        password: cleanPass,
        fullName: cleanFullName,
        ...(cleanReferralCode.length > 0 ? { referralCode: cleanReferralCode } : {}),
      });
    } else {
      const firstIssue = result.error.issues[0]?.message;
      setValidationError(firstIssue ?? t('error_missing_fields'));
    }
  };

  const submitLogin = async (cleanEmail: string, cleanPass: string) => {
    const result = LoginValidation.safeParse({
      email: cleanEmail,
      password: cleanPass,
    });

    if (result.success) {
      await props.onSubmit({
        email: cleanEmail,
        password: cleanPass,
      });
    } else {
      const firstIssue = result.error.issues[0]?.message;
      setValidationError(firstIssue ?? t('error_missing_fields'));
    }
  };

  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault();
    setValidationError(null);
    props.onClearError();

    const cleanEmail = email.trim();
    const cleanPass = password.trim();

    if (props.isSignUp) {
      await submitSignUp(cleanEmail, cleanPass);
      return;
    }

    await submitLogin(cleanEmail, cleanPass);
  };

  const displayError = validationError ?? props.activeError;

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-2.5 sm:gap-3">
      {/* Họ và tên (chỉ xuất hiện ở form Đăng ký) */}
      {props.isSignUp && (
        <div className="relative flex items-center">
          <svg
            className="pointer-events-none absolute left-3.5 text-[#7D828A] sm:left-4"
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
            <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
            <circle cx="12" cy="7" r="4" />
          </svg>
          <input
            id="auth-full-name"
            name="fullName"
            autoComplete="name"
            suppressHydrationWarning
            type="text"
            value={fullName}
            onChange={(e) => {
              setFullName(e.target.value);
              if (validationError) {
                setValidationError(null);
              }
              props.onClearError();
            }}
            placeholder={t('input_fullname_placeholder')}
            className="h-10 w-full rounded-full border border-[#ECE6DA] bg-white pr-4 pl-10 text-xs font-medium text-[#23272D] placeholder-[#7D828A] transition-all outline-none focus:border-[#EF6B5B] focus:ring-3 focus:ring-[#EF6B5B]/15 sm:h-11 sm:pl-11 sm:text-sm"
          />
        </div>
      )}

      {/* Ô nhập Email với kiểm tra thời gian thực (Debounce 400ms & onBlur) */}
      <AuthEmailInput
        email={email}
        emailError={emailError}
        emailTouched={emailTouched}
        onChange={handleEmailChange}
        onBlur={handleEmailBlur}
        placeholder={t('input_identifier_placeholder')}
      />

      {/* Ô nhập Mật khẩu */}
      <div className="flex flex-col gap-1.5">
        <AuthPasswordField
          id="auth-password"
          name="password"
          autoComplete={props.isSignUp ? 'new-password' : 'current-password'}
          showPassword={showPassword}
          value={password}
          onChange={(val) => {
            setPassword(val);
            if (validationError) {
              setValidationError(null);
            }
            props.onClearError();
          }}
          onToggleShow={() => {
            setShowPassword(!showPassword);
          }}
          placeholder={t('input_password_placeholder')}
          borderClass={resolvePasswordBorderClass(
            props.isSignUp,
            password.length,
            passwordStrength.isAllMet,
          )}
        />

        {/* Ràng buộc mật khẩu (chỉ hiển thị khi đã nhập nhưng chưa hợp lệ) */}
        {props.isSignUp && password.length > 0 && !passwordStrength.isAllMet && (
          <p className="px-3 text-[11px] leading-tight text-[#C83E3B]">
            Mật khẩu tối thiểu 8 ký tự, gồm ít nhất 1 chữ cái và 1 chữ số.
          </p>
        )}
      </div>

      {/* Xác nhận Mật khẩu (chỉ xuất hiện ở form Đăng ký) */}
      {props.isSignUp && (
        <div className="flex flex-col gap-1">
          <AuthPasswordField
            id="auth-confirm-password"
            name="confirmPassword"
            autoComplete="new-password"
            showPassword={showConfirmPassword}
            value={confirmPassword}
            onChange={(val) => {
              setConfirmPassword(val);
              if (validationError) {
                setValidationError(null);
              }
              props.onClearError();
            }}
            onToggleShow={() => {
              setShowConfirmPassword(!showConfirmPassword);
            }}
            placeholder="Xác nhận mật khẩu"
            borderClass={resolveConfirmBorderClass(isConfirmEntered, isConfirmMatch)}
          />

          {/* Trạng thái xác nhận mật khẩu thời gian thực */}
          <ConfirmPasswordIndicator isEntered={isConfirmEntered} isMatch={isConfirmMatch} />
        </div>
      )}

      {/* Mã giới thiệu tùy chọn (tự động điền khi mở link /dang-ky?ref=...) */}
      {props.isSignUp && (
        <div className="flex flex-col gap-1">
          <div className="relative flex items-center">
            <svg
              className="pointer-events-none absolute left-3.5 text-[#7D828A] sm:left-4"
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
              <path d="M20 12v10H4V12" />
              <path d="M2 7h20v5H2z" />
              <path d="M12 22V7" />
              <path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z" />
              <path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z" />
            </svg>
            <input
              id="auth-referral-code"
              name="referralCode"
              autoComplete="off"
              suppressHydrationWarning
              type="text"
              maxLength={32}
              value={referralCode}
              onChange={(e) => {
                setReferralCode(e.target.value.toUpperCase());
                if (validationError) {
                  setValidationError(null);
                }
                props.onClearError();
              }}
              placeholder="Mã giới thiệu (không bắt buộc)"
              className="h-10 w-full rounded-full border border-[#ECE6DA] bg-white pr-4 pl-10 font-mono text-xs font-semibold text-[#23272D] placeholder-[#7D828A] transition-all outline-none placeholder:font-sans placeholder:font-normal focus:border-[#EF6B5B] focus:ring-3 focus:ring-[#EF6B5B]/15 sm:h-11 sm:pl-11 sm:text-sm"
            />
          </div>
          {props.initialReferralCode &&
            referralCode.trim().toUpperCase() === props.initialReferralCode && (
              <p className="px-3 text-[11px] font-semibold text-[#D95D4C]">
                Đã tự động nhận mã giới thiệu từ liên kết mời
              </p>
            )}
        </div>
      )}

      {/* Hàng: Ghi nhớ đăng nhập & Quên mật khẩu (chỉ hiển thị ở sign-in) */}
      {!props.isSignUp && (
        <AuthRememberForgotRow
          rememberMe={rememberMe}
          rememberLabel={t('remember_me')}
          forgotLabel={t('forgot_password')}
          onToggleRemember={setRememberMe}
        />
      )}

      {/* Thông báo thành công */}
      {props.successMessage && (
        <div className="rounded-xl bg-[#ECFDF5] px-3 py-1.5 text-center text-xs font-semibold text-[#15803D]">
          {props.successMessage}
        </div>
      )}

      {/* Thông báo lỗi tổng thể */}
      {displayError && (
        <div
          role="alert"
          className="flex items-center gap-1.5 pt-0.5 text-xs font-semibold text-[#C83E3B]"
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
        disabled={isSubmitDisabled}
        className="mt-0.5 flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-full border-0 bg-[#EF6B5B] text-sm font-bold text-white transition-all hover:bg-[#D95D4C] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 sm:h-11 sm:text-base"
      >
        {props.isLoading ? (
          <>
            <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent sm:h-4 sm:w-4" />
            <span>{props.isSignUp ? 'Đang tạo tài khoản...' : t('btn_logging_in')}</span>
          </>
        ) : (
          <span>{props.isSignUp ? t('btn_signup') : t('btn_login')}</span>
        )}
      </button>
    </form>
  );
};
