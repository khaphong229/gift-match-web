/**
 * Component AuthEmailForm: Biểu mẫu nhập thông tin đăng nhập hoặc đăng ký bằng email.
 */

'use client';

import { useRef, useState } from 'react';
import { AppIcon } from '@/components/icons';
import { Button, TextField } from '@/components/ui';
import {
  evaluatePasswordStrength,
  LoginValidation,
  RegisterValidation,
} from '@/validations/AuthValidation';
import { isValidReferralCode } from '@/validations/ReferralValidation';
import { resolveConfirmFeedback } from '../utils/passwordFeedback';
import { AuthFormMessage } from './AuthFormMessage';
import { AuthPasswordField } from './AuthPasswordField';
import { AuthRememberForgotRow } from './AuthRememberForgotRow';

/** Quy tắc mật khẩu hiển thị dưới ô mật khẩu khi đăng ký */
const PASSWORD_RULE_HINT = 'Mật khẩu ít nhất 8 ký tự, gồm chữ và số';

/**
 * Báo lỗi quy tắc mật khẩu khi đăng ký, chỉ hiện sau khi đã nhập mà chưa đạt.
 *
 * @param isSignUp - Có đang ở form đăng ký hay không.
 * @param password - Mật khẩu đang nhập.
 * @returns Thông báo lỗi hoặc `undefined` khi chưa nhập hoặc đã hợp lệ.
 */
const resolvePasswordError = (isSignUp: boolean, password: string) =>
  isSignUp && password.length > 0 && !evaluatePasswordStrength(password).isAllMet
    ? PASSWORD_RULE_HINT
    : undefined;

export type AuthEmailFormData = {
  email: string;
  password: string;
  fullName?: string;
  firstName?: string;
  lastName?: string;
  referralCode?: string;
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
  initialReferralCode?: string;
  onSubmit: (data: AuthEmailFormData) => Promise<void>;
  onClearError: () => void;
}) => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [emailError, setEmailError] = useState<string | null>(null);
  const [emailTouched, setEmailTouched] = useState(false);
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [referralCode, setReferralCode] = useState(props.initialReferralCode ?? '');
  const [rememberMe, setRememberMe] = useState(true);
  const [validationError, setValidationError] = useState<string | null>(null);

  const emailDebounceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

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
      setValidationError(firstIssue ?? 'Vui lòng nhập đầy đủ thông tin');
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
      setValidationError(firstIssue ?? 'Vui lòng nhập đầy đủ thông tin');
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

  const clearErrors = () => {
    if (validationError) {
      setValidationError(null);
    }
    props.onClearError();
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3">
      {props.isSignUp && (
        <TextField
          id="auth-full-name"
          name="fullName"
          label="Họ và tên"
          hideLabel
          autoComplete="name"
          value={fullName}
          placeholder="Họ và tên"
          leftIcon={<AppIcon name="user" size={18} />}
          onChange={(e) => {
            setFullName(e.target.value);
            clearErrors();
          }}
        />
      )}

      {/* Email kiểm tra định dạng sau 400ms ngừng gõ và khi rời ô */}
      <TextField
        id="auth-email"
        name="email"
        type="email"
        label="Email"
        hideLabel
        autoComplete="email"
        value={email}
        placeholder="Email"
        error={emailTouched && emailError ? emailError : undefined}
        leftIcon={<AppIcon name="mail" size={18} />}
        onChange={handleEmailChange}
        onBlur={handleEmailBlur}
      />

      <AuthPasswordField
        id="auth-password"
        name="password"
        label="Mật khẩu"
        hideLabel
        autoComplete={props.isSignUp ? 'new-password' : 'current-password'}
        value={password}
        placeholder="Mật khẩu"
        error={resolvePasswordError(props.isSignUp, password)}
        onChange={(value) => {
          setPassword(value);
          clearErrors();
        }}
      />

      {props.isSignUp && (
        <AuthPasswordField
          id="auth-confirm-password"
          name="confirmPassword"
          label="Xác nhận mật khẩu"
          hideLabel
          autoComplete="new-password"
          value={confirmPassword}
          placeholder="Xác nhận mật khẩu"
          {...resolveConfirmFeedback(confirmPassword, password)}
          onChange={(value) => {
            setConfirmPassword(value);
            clearErrors();
          }}
        />
      )}

      {/* Mã giới thiệu tự điền khi mở link /dang-ky?ref=... */}
      {props.isSignUp && (
        <TextField
          id="auth-referral-code"
          name="referralCode"
          label="Mã giới thiệu"
          hideLabel
          autoComplete="off"
          maxLength={32}
          value={referralCode}
          placeholder="Mã giới thiệu (không bắt buộc)"
          helperText={
            props.initialReferralCode &&
            referralCode.trim().toUpperCase() === props.initialReferralCode
              ? 'Đã tự động nhận mã giới thiệu từ liên kết mời'
              : undefined
          }
          leftIcon={<AppIcon name="gift" size={18} />}
          onChange={(e) => {
            setReferralCode(e.target.value.toUpperCase());
            clearErrors();
          }}
        />
      )}

      {!props.isSignUp && (
        <AuthRememberForgotRow
          rememberMe={rememberMe}
          rememberLabel="Ghi nhớ đăng nhập"
          forgotLabel="Quên mật khẩu?"
          onToggleRemember={setRememberMe}
        />
      )}

      {displayError && <AuthFormMessage tone="error" message={displayError} />}

      <Button
        type="submit"
        variant="primary"
        fullWidth
        isLoading={props.isLoading}
        loadingText={props.isSignUp ? 'Đang tạo tài khoản...' : 'Đang đăng nhập...'}
      >
        {props.isSignUp ? 'Đăng ký' : 'Đăng nhập'}
      </Button>
    </form>
  );
};
