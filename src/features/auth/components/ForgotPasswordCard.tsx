/**
 * Component ForgotPasswordCard: Màn Quên mật khẩu.
 *
 * Người dùng nhập email đăng ký để nhận liên kết đặt lại mật khẩu qua email.
 */

'use client';

import { useEffect, useState } from 'react';
import { AppIcon } from '@/components/icons';
import { Button, TextField, toast } from '@/components/ui';
import { authApi } from '@/features/auth/services/authApi';
import { ForgotPasswordValidation } from '@/validations/AuthValidation';
import { getAuthErrorMessage } from '../utils/authErrors';
import { AuthLayoutWrapper } from './AuthLayoutWrapper';
import { AuthBackLink } from './AuthSocialSection';

/** Số giây phải chờ trước khi gửi lại yêu cầu, tránh spam email */
const RESEND_COOLDOWN_SECONDS = 60;

const SUCCESS_MESSAGE =
  'Yêu cầu đặt lại mật khẩu đã được gửi đến email của bạn. Vui lòng kiểm tra hộp thư.';

/**
 * Màn quên mật khẩu.
 *
 * @param props - Email mặc định, dùng trong môi trường kiểm thử.
 * @returns Trang quên mật khẩu.
 */
export const ForgotPasswordCard = (props: { defaultEmail?: string }) => {
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  // Đếm ngược thời gian chờ gửi lại sau khi gửi thành công
  useEffect(() => {
    const timer =
      cooldown > 0
        ? setTimeout(() => {
            setCooldown((prev) => prev - 1);
          }, 1000)
        : null;

    return () => {
      if (timer !== null) {
        clearTimeout(timer);
      }
    };
  }, [cooldown]);

  const isCoolingDown = cooldown > 0;

  const handleSubmit = async (event: React.SyntheticEvent) => {
    event.preventDefault();
    if (isCoolingDown) {
      return;
    }
    setErrorMessage(null);

    const cleanEmail = (email === '' ? (props.defaultEmail ?? '') : email).trim();
    const parseResult = ForgotPasswordValidation.safeParse({ email: cleanEmail });
    if (!parseResult.success) {
      setErrorMessage(parseResult.error.issues[0]?.message ?? 'Email không đúng định dạng');
      return;
    }

    setIsSubmitting(true);
    try {
      await authApi.forgotPassword({ email: cleanEmail });
      toast.success('Đã gửi email khôi phục', { message: SUCCESS_MESSAGE });
      setCooldown(RESEND_COOLDOWN_SECONDS);
    } catch (error) {
      setErrorMessage(getAuthErrorMessage(error, 'Không thể gửi yêu cầu đặt lại mật khẩu'));
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <AuthLayoutWrapper
      title="Quên mật khẩu"
      description="Nhập email đăng ký để nhận liên kết đặt lại mật khẩu."
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-3.5">
        <TextField
          id="forgot-email"
          name="email"
          type="email"
          label="Email"
          shape="rounded"
          autoComplete="email"
          value={email}
          placeholder="Nhập email của bạn"
          disabled={isSubmitting}
          error={errorMessage ?? undefined}
          onChange={(event) => {
            setEmail(event.target.value);
            setErrorMessage(null);
          }}
        />

        <Button
          type="submit"
          variant="primary"
          size="lg"
          fullWidth
          className="h-13"
          disabled={isCoolingDown}
          isLoading={isSubmitting}
          loadingText="Đang xử lý..."
          leftIcon={isCoolingDown ? <AppIcon name="clock" size={16} /> : undefined}
        >
          {isCoolingDown ? `Gửi lại sau ${cooldown}s` : 'Gửi liên kết khôi phục'}
        </Button>
      </form>
      <AuthBackLink label="Quay lại đăng nhập" href="/dang-nhap" />
    </AuthLayoutWrapper>
  );
};
