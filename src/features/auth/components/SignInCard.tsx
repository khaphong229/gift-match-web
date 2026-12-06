/**
 * Component SignInCard: Thẻ đăng nhập tài khoản GiftMatch chuyên biệt.
 * Tài khoản chưa xác thực email sẽ được chuyển sang bước nhập OTP ngay trong thẻ.
 */

'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { toast } from '@/components/ui';
import { useAuth } from '@/features/auth/hooks/useAuth';
import type { ApiUserEntity } from '@/features/auth/types';
import { requestGoogleAuthCode } from '@/features/auth/utils/googleAuth';
import { isAdminUser } from '@/features/auth/utils/roleUtils';
import type { AuthEmailFormData } from './AuthEmailForm';
import { AuthEmailForm } from './AuthEmailForm';
import { AuthLayoutWrapper } from './AuthLayoutWrapper';
import { AuthOtpForm } from './AuthOtpForm';
import { AuthGoogleSection, AuthSwitchLink } from './AuthSocialSection';

const resolveWelcomeName = (user?: ApiUserEntity): string => {
  const trimmed = user?.fullName?.trim();
  if (trimmed && trimmed.length > 0) {
    return trimmed;
  }
  const parts = [user?.firstName, user?.lastName].filter(Boolean).join(' ');
  if (parts.length > 0) {
    return parts;
  }
  return user?.email ?? '';
};

/** Mã lỗi backend trả về khi đăng nhập bằng tài khoản chưa xác thực OTP. */
const EMAIL_NOT_VERIFIED_CODE = 'EMAIL_NOT_VERIFIED';

const resolveHomePath = (user?: ApiUserEntity) => (isAdminUser(user) ? '/admin' : '/trang-chu');

const resolveWelcomeMessage = (user?: ApiUserEntity) => {
  const userName = resolveWelcomeName(user);
  return userName.length > 0
    ? `Chào mừng bạn quay trở lại, ${userName}!`
    : 'Chào mừng bạn quay trở lại với GiftMatch!';
};

/**
 * Thẻ xác thực đăng nhập người dùng.
 *
 * @returns Component giao diện đăng nhập GiftMatch.
 */
export const SignInCard = () => {
  const router = useRouter();
  const {
    loginWithEmail,
    loginWithGoogle,
    verifyRegisterOtp,
    resendRegisterOtp,
    status,
    errorMessage: authErrorMessage,
    clearError,
  } = useAuth();

  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleError, setGoogleError] = useState<string | null>(null);
  // Thông tin đăng nhập của tài khoản chưa xác thực: có giá trị thì hiển thị bước nhập OTP
  const [unverifiedLogin, setUnverifiedLogin] = useState<AuthEmailFormData | null>(null);

  const isLoading = status === 'loading' || googleLoading;

  const handleClearAllErrors = () => {
    clearError();
    setGoogleError(null);
  };

  const handleEmailFormSubmit = async (data: AuthEmailFormData) => {
    handleClearAllErrors();
    const result = await loginWithEmail({
      email: data.email,
      password: data.password,
    });

    if (result.success) {
      toast.success(result.message ?? 'Đăng nhập thành công', {
        message: resolveWelcomeMessage(result.user),
      });
      router.push(resolveHomePath(result.user));
      return;
    }

    if (result.errorCode === EMAIL_NOT_VERIFIED_CODE) {
      clearError();
      setUnverifiedLogin(data);
      toast.info('Tài khoản chưa xác thực email', {
        message: 'Nhập mã OTP đã gửi tới email hoặc bấm gửi lại mã mới',
      });
    }
  };

  const handleVerifyOtp = async (otp: string) => {
    if (!unverifiedLogin) {
      return;
    }
    const verifyResult = await verifyRegisterOtp({ email: unverifiedLogin.email, otp });
    if (!verifyResult.success) {
      toast.error(verifyResult.message ?? 'Mã OTP không hợp lệ hoặc đã hết hạn');
      return;
    }

    // Xác thực xong thì đăng nhập lại bằng thông tin người dùng vừa nhập
    const loginRes = await loginWithEmail({
      email: unverifiedLogin.email,
      password: unverifiedLogin.password,
    });
    if (loginRes.success) {
      setUnverifiedLogin(null);
      toast.success('Xác thực email thành công', {
        message: resolveWelcomeMessage(loginRes.user),
      });
      router.push(resolveHomePath(loginRes.user));
    }
  };

  const handleResendOtp = async () => {
    if (!unverifiedLogin) {
      return false;
    }
    const resendResult = await resendRegisterOtp({ email: unverifiedLogin.email });
    if (!resendResult.success) {
      toast.error(resendResult.message ?? 'Không thể gửi lại mã OTP');
    }
    return resendResult.success;
  };

  const handleBackToLogin = () => {
    setUnverifiedLogin(null);
    clearError();
  };

  const handleGoogleSignIn = async () => {
    handleClearAllErrors();
    setGoogleLoading(true);
    try {
      const code = await requestGoogleAuthCode();
      const result = await loginWithGoogle({
        code,
        redirectUri: 'postmessage',
      });

      if (result.success) {
        toast.success(result.message ?? 'Đăng nhập Google thành công', {
          message: resolveWelcomeMessage(result.user),
        });
        router.push(resolveHomePath(result.user));
      } else {
        setGoogleError(result.message ?? 'Đăng nhập Google không thành công');
      }
    } catch (error) {
      setGoogleError(error instanceof Error ? error.message : 'Đăng nhập Google không thành công');
    } finally {
      setGoogleLoading(false);
    }
  };

  const effectiveError = googleError ?? authErrorMessage;

  if (unverifiedLogin) {
    return (
      <AuthLayoutWrapper
        eyebrow="GiftMatch · Xác thực email"
        title="Nhập mã GiGi vừa gửi"
        subtitle={
          <>
            Tài khoản <strong className="font-semibold text-gm-ink">{unverifiedLogin.email}</strong>{' '}
            chưa xác thực email. Nhập mã OTP đã gửi hoặc bấm gửi lại mã mới.{' '}
            <button
              type="button"
              onClick={handleBackToLogin}
              className="cursor-pointer font-semibold text-gm-primary-ink underline underline-offset-2 hover:text-gm-primary"
            >
              Quay lại đăng nhập
            </button>
          </>
        }
        bubbleLeft="Xin chào!"
        bubbleRight="Happy birthday!"
        mascotVariant="reminder"
        cardClassName="max-w-[500px]"
      >
        <AuthOtpForm
          email={unverifiedLogin.email}
          isLoading={isLoading}
          activeError={authErrorMessage}
          initialCountdown={0}
          onVerify={handleVerifyOtp}
          onResend={handleResendOtp}
          onBack={handleBackToLogin}
        />
      </AuthLayoutWrapper>
    );
  }

  return (
    <AuthLayoutWrapper
      eyebrow="GiftMatch · Đăng nhập một chạm"
      title={'Mở hộp quà của bạn\ntrong 5 giây'}
      cardTitle="Đăng nhập"
      bubbleLeft="Xin chào!"
      bubbleRight="Happy birthday!"
    >
      <AuthEmailForm
        isSignUp={false}
        isLoading={isLoading}
        activeError={effectiveError}
        onSubmit={handleEmailFormSubmit}
        onClearError={handleClearAllErrors}
      />

      <AuthGoogleSection
        isDisabled={isLoading}
        isGoogleLoading={googleLoading}
        onClick={() => {
          void handleGoogleSignIn();
        }}
      />

      <AuthSwitchLink prompt="Bạn chưa có tài khoản?" label="Đăng ký ngay" href="/dang-ky" />
    </AuthLayoutWrapper>
  );
};
