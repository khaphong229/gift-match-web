/**
 * Component PasswordChangeCard: Màn đặt lại mật khẩu.
 *
 * Đọc `hash` và `expires` từ query params, kiểm tra mật khẩu và gọi API `/auth/reset/password`.
 */

'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { AppIcon } from '@/components/icons';
import { Button, InlineAlert, toast } from '@/components/ui';
import { authApi } from '@/features/auth/services/authApi';
import { PasswordChangeValidation } from '@/validations/AuthValidation';
import { getAuthErrorMessage } from '../utils/authErrors';
import { resolveConfirmFeedback } from '../utils/passwordFeedback';
import { AuthFormMessage } from './AuthFormMessage';
import { AuthLayoutWrapper } from './AuthLayoutWrapper';
import { AuthPasswordField } from './AuthPasswordField';

/** Nút quay lại trang đăng nhập ở góc phải header */
const BACK_TO_SIGN_IN = (
  <Button
    variant="secondary"
    size="sm"
    href="/dang-nhap"
    leftIcon={<AppIcon name="arrow-left" size={14} />}
  >
    Quay lại
  </Button>
);

/** Độ dài tối thiểu của mật khẩu mới */
const MIN_PASSWORD_LENGTH = 6;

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
 * Biểu mẫu nhập mật khẩu mới và xác nhận mật khẩu.
 *
 * @param props - Trạng thái gửi, thông báo lỗi/thành công và các hàm xử lý.
 * @returns Form đặt lại mật khẩu.
 */
const PasswordResetForm = (props: {
  isSubmitting: boolean;
  activeErrorMessage: string | null;
  successMessage: string | null;
  onSubmit: (password: string, confirmPassword: string) => Promise<void>;
  onClearError: () => void;
}) => {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const isTooShort = password.length > 0 && password.length < MIN_PASSWORD_LENGTH;

  const handleSubmit = (event: React.SyntheticEvent) => {
    event.preventDefault();
    void props.onSubmit(password, confirmPassword);
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <AuthPasswordField
        id="new-password"
        name="password"
        label="Mật khẩu mới"
        autoComplete="new-password"
        value={password}
        placeholder="Mật khẩu mới"
        error={isTooShort ? 'Mật khẩu phải có tối thiểu 6 ký tự' : undefined}
        onChange={(value) => {
          setPassword(value);
          props.onClearError();
        }}
      />

      <AuthPasswordField
        id="confirm-password"
        name="confirmPassword"
        label="Xác nhận mật khẩu"
        autoComplete="new-password"
        value={confirmPassword}
        placeholder="Nhập lại mật khẩu"
        {...resolveConfirmFeedback(confirmPassword, password)}
        onChange={(value) => {
          setConfirmPassword(value);
          props.onClearError();
        }}
      />

      {props.successMessage && <AuthFormMessage tone="success" message={props.successMessage} />}
      {props.activeErrorMessage && !props.successMessage && (
        <AuthFormMessage tone="error" message={props.activeErrorMessage} />
      )}

      <Button
        type="submit"
        variant="primary"
        size="lg"
        fullWidth
        disabled={Boolean(props.successMessage)}
        isLoading={props.isSubmitting}
        loadingText="Đang xử lý..."
      >
        Đặt lại mật khẩu
      </Button>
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
    urlError = 'Đường dẫn không hợp lệ';
  } else if (urlErrorCode === 'expired') {
    urlError = 'Liên kết này đã hết hạn, vui lòng yêu cầu gửi lại email khôi phục';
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
      setValidationError(firstIssue ?? 'Mật khẩu xác nhận không khớp');
      return;
    }

    setIsSubmitting(true);
    try {
      await authApi.resetPassword({
        password: cleanPassword,
        hash: hash.trim(),
      });

      const successText = 'Đặt lại mật khẩu thành công!';
      setSuccessMessage(successText);
      toast.success('Thành công', { message: successText });

      // Chuyển hướng về trang /dang-nhap sau 2 giây theo yêu cầu
      setTimeout(() => {
        router.push('/dang-nhap');
      }, 2000);
    } catch (error) {
      setServerError(getAuthErrorMessage(error, 'Đặt lại mật khẩu thất bại'));
    } finally {
      setIsSubmitting(false);
    }
  };

  const activeErrorMessage = validationError ?? serverError;

  return (
    <AuthLayoutWrapper
      eyebrow="GiftMatch · Bảo mật tài khoản"
      title="GiGi tạo mật khẩu mới"
      subtitle="Hãy nhập mật khẩu mới cho tài khoản của bạn"
      cardTitle="Tạo mật khẩu mới"
      bubbleLeft="Ting ting!"
      headerAction={BACK_TO_SIGN_IN}
    >
      {urlError ? (
        <div className="flex flex-col gap-4">
          <InlineAlert variant="error" message={urlError} />
          <Button variant="primary" fullWidth href="/dang-nhap">
            Quay lại
          </Button>
        </div>
      ) : (
        <PasswordResetForm
          isSubmitting={isSubmitting}
          activeErrorMessage={activeErrorMessage}
          successMessage={successMessage}
          onSubmit={handleFormSubmit}
          onClearError={() => {
            setValidationError(null);
            setServerError(null);
          }}
        />
      )}
    </AuthLayoutWrapper>
  );
};
