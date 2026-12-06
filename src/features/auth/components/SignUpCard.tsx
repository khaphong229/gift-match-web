/**
 * Component SignUpCard: Thẻ đăng ký tài khoản GiftMatch chuyên biệt kèm xác thực OTP.
 */

'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from '@/components/ui';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { requestGoogleAuthCode } from '@/features/auth/utils/googleAuth';
import { fetchWalletOverview } from '@/features/wallet/slices/walletSlice';
import { useAppDispatch } from '@/stores/hooks';
import { isValidReferralCode } from '@/validations/ReferralValidation';
import type { AuthEmailFormData } from './AuthEmailForm';
import { AuthEmailForm } from './AuthEmailForm';
import { AuthLayoutWrapper } from './AuthLayoutWrapper';
import { AuthOtpForm } from './AuthOtpForm';
import { AuthGoogleSection, AuthSwitchLink } from './AuthSocialSection';

const PENDING_REFERRAL_STORAGE_KEY = 'giftmatch_pending_referral_code';

const resolveInitialReferralCode = (rawQueryRef: string | null): string => {
  const cleanQueryRef = rawQueryRef?.trim().toUpperCase() ?? '';
  if (isValidReferralCode(cleanQueryRef)) {
    return cleanQueryRef;
  }
  if (typeof window !== 'undefined') {
    const stored = sessionStorage.getItem(PENDING_REFERRAL_STORAGE_KEY)?.trim().toUpperCase() ?? '';
    if (isValidReferralCode(stored)) {
      return stored;
    }
  }
  return '';
};

/**
 * Thẻ xác thực đăng ký người dùng mới.
 *
 * @returns Component giao diện đăng ký GiftMatch kèm bước OTP.
 */
export const SignUpCard = () => {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const searchParams: { get: (name: string) => string | null } | null = useSearchParams();
  const queryRefCode = searchParams?.get('ref') ?? null;
  const initialReferralCode = resolveInitialReferralCode(queryRefCode);

  const {
    registerWithEmail,
    verifyRegisterOtp,
    resendRegisterOtp,
    loginWithEmail,
    loginWithGoogle,
    pendingEmail,
    status,
    errorMessage: authErrorMessage,
    clearError,
  } = useAuth();

  const [step, setStep] = useState<'form' | 'otp'>('form');
  const [userEmail, setUserEmail] = useState('');
  const [userPassword, setUserPassword] = useState('');
  const [googleLoading, setGoogleLoading] = useState(false);
  const [googleError, setGoogleError] = useState<string | null>(null);

  const isLoading = status === 'loading' || googleLoading;

  const handleClearAllErrors = () => {
    clearError();
    setGoogleError(null);
  };

  useEffect(() => {
    const cleanQueryRef = queryRefCode?.trim().toUpperCase() ?? '';
    if (typeof window !== 'undefined' && isValidReferralCode(cleanQueryRef)) {
      sessionStorage.setItem(PENDING_REFERRAL_STORAGE_KEY, cleanQueryRef);
    }
  }, [queryRefCode]);

  const handleEmailFormSubmit = async (data: AuthEmailFormData) => {
    setUserEmail(data.email);
    setUserPassword(data.password);

    const cleanReferralCode = data.referralCode?.trim().toUpperCase();
    const ok = await registerWithEmail({
      email: data.email,
      password: data.password,
      fullName: data.fullName ?? '',
      ...(cleanReferralCode ? { referralCode: cleanReferralCode } : {}),
    });

    if (ok) {
      setStep('otp');
      toast.success('Đã gửi mã OTP', {
        message: 'Mã 6 số đã được gửi qua email để kích hoạt tài khoản',
      });
    }
  };

  const handleVerifyOtp = async (otp: string) => {
    const targetEmail = pendingEmail ?? userEmail;
    const verifyResult = await verifyRegisterOtp({
      email: targetEmail,
      otp,
    });

    if (!verifyResult.success) {
      toast.error(verifyResult.message ?? 'Mã OTP không hợp lệ hoặc đã hết hạn');
      return;
    }

    if (typeof window !== 'undefined') {
      sessionStorage.removeItem(PENDING_REFERRAL_STORAGE_KEY);
    }

    const loginRes = await loginWithEmail({
      email: targetEmail,
      password: userPassword,
    });

    if (loginRes.success) {
      void dispatch(fetchWalletOverview());
      router.push('/trang-chu');
    } else {
      router.push('/dang-nhap');
    }
  };

  const handleResendOtp = async () => {
    const targetEmail = pendingEmail ?? userEmail;
    const resendResult = await resendRegisterOtp({ email: targetEmail });
    if (!resendResult.success) {
      toast.error(resendResult.message ?? 'Không thể gửi lại mã OTP');
    }
    return resendResult.success;
  };

  const handleGoogleSignUp = async () => {
    handleClearAllErrors();
    setGoogleLoading(true);
    try {
      const storedRef =
        typeof window === 'undefined'
          ? undefined
          : (sessionStorage.getItem(PENDING_REFERRAL_STORAGE_KEY)?.trim().toUpperCase() ??
            undefined);
      const effectiveRef = initialReferralCode.length > 0 ? initialReferralCode : storedRef;

      const code = await requestGoogleAuthCode();
      const result = await loginWithGoogle({
        code,
        redirectUri: 'postmessage',
        ...(effectiveRef ? { referralCode: effectiveRef } : {}),
      });

      if (result.success) {
        if (typeof window !== 'undefined') {
          sessionStorage.removeItem(PENDING_REFERRAL_STORAGE_KEY);
        }
        void dispatch(fetchWalletOverview());
        router.push('/trang-chu');
      } else {
        setGoogleError(result.message ?? 'Đăng ký Google không thành công');
      }
    } catch (error) {
      setGoogleError(error instanceof Error ? error.message : 'Đăng ký Google không thành công');
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleBackToForm = () => {
    setStep('form');
    clearError();
  };

  const isOtpStep = step === 'otp';

  const otpSubtitle = (
    <>
      Mã 6 số đã gửi tới{' '}
      <strong className="font-semibold text-gm-ink">{pendingEmail ?? userEmail}</strong> qua email.{' '}
      <button
        type="button"
        onClick={handleBackToForm}
        className="cursor-pointer font-semibold text-gm-primary-ink underline underline-offset-2 hover:text-gm-primary"
      >
        Đổi email
      </button>
    </>
  );

  return (
    <AuthLayoutWrapper
      eyebrow={isOtpStep ? 'Bước 2/3 · Xác thực' : 'GiftMatch · Đăng ký tài khoản mới'}
      title={isOtpStep ? 'Nhập mã GiGi vừa gửi' : 'Tạo tài khoản mới\nnhận quà bất ngờ'}
      subtitle={
        isOtpStep
          ? otpSubtitle
          : 'Tạo tài khoản GiftMatch nhanh chóng để lưu hồ sơ người nhận và lịch nhắc quà.'
      }
      cardTitle={isOtpStep ? undefined : 'Đăng ký'}
      bubbleLeft="Xin chào!"
      bubbleRight="Happy birthday!"
      mascotVariant={isOtpStep ? 'reminder' : 'default'}
      cardClassName={isOtpStep ? 'max-w-[500px]' : undefined}
    >
      {isOtpStep ? (
        <AuthOtpForm
          email={pendingEmail ?? userEmail}
          isLoading={isLoading}
          activeError={authErrorMessage}
          onVerify={handleVerifyOtp}
          onResend={handleResendOtp}
          onBack={handleBackToForm}
        />
      ) : (
        <>
          <AuthEmailForm
            isSignUp={true}
            isLoading={isLoading}
            activeError={googleError ?? authErrorMessage}
            initialReferralCode={initialReferralCode}
            onSubmit={handleEmailFormSubmit}
            onClearError={handleClearAllErrors}
          />

          <AuthGoogleSection
            isDisabled={isLoading}
            isGoogleLoading={googleLoading}
            onClick={() => {
              void handleGoogleSignUp();
            }}
          />

          <AuthSwitchLink prompt="Bạn đã có tài khoản?" label="Đăng nhập ngay" href="/dang-nhap" />
        </>
      )}
    </AuthLayoutWrapper>
  );
};
