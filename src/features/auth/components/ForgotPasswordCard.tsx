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
      eyebrow="GiftMatch · Xác nhận tài khoản"
      title="GiGi xác nhận"
      subtitle="Nhập email của bạn để chúng tôi thiết lập mật khẩu mới cho bạn"
      cardTitle="Quên mật khẩu"
      bubbleLeft="Ting ting!"
      headerAction={BACK_TO_SIGN_IN}
      mascotVariant="reminder"
    >
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <TextField
          id="forgot-email"
          name="email"
          type="email"
          label="Email của bạn"
          hideLabel
          autoComplete="email"
          value={email}
          placeholder="Nhập email của bạn"
          disabled={isSubmitting}
          error={errorMessage ?? undefined}
          leftIcon={<AppIcon name="mail" size={18} />}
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
          disabled={isCoolingDown}
          isLoading={isSubmitting}
          loadingText="Đang xử lý..."
          leftIcon={isCoolingDown ? <AppIcon name="clock" size={16} /> : undefined}
          rightIcon={isCoolingDown ? undefined : <AppIcon name="arrow-right" size={16} />}
        >
          {isCoolingDown ? `Gửi lại sau ${cooldown}s` : 'Xác nhận'}
        </Button>
      </form>
    </AuthLayoutWrapper>
  );
};
