/**
 * Component SignUpCard: Thẻ đăng ký tài khoản GiftMatch chuyên biệt kèm xác thực OTP.
 */

'use client';

import { googleLogo } from '@assets';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { fetchWalletOverview } from '@/features/wallet/slices/walletSlice';
import { Link, useRouter } from '@/libs/I18nNavigation';
import { useAppDispatch } from '@/stores/hooks';
import { isValidReferralCode } from '@/validations/ReferralValidation';
import type { AuthEmailFormData } from './AuthEmailForm';
import { AuthEmailForm } from './AuthEmailForm';
import { AuthLayoutWrapper } from './AuthLayoutWrapper';
import { AuthOtpForm } from './AuthOtpForm';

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
  const t = useTranslations('AuthPage');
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
    pendingEmail,
    status,
    errorMessage: authErrorMessage,
    clearError,
  } = useAuth();

  const [step, setStep] = useState<'form' | 'otp'>('form');
  const [userEmail, setUserEmail] = useState('');
  const [userPassword, setUserPassword] = useState('');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const isLoading = status === 'loading';

  useEffect(() => {
    const cleanQueryRef = queryRefCode?.trim().toUpperCase() ?? '';
    if (typeof window !== 'undefined' && isValidReferralCode(cleanQueryRef)) {
      sessionStorage.setItem(PENDING_REFERRAL_STORAGE_KEY, cleanQueryRef);
    }
  }, [queryRefCode]);

  const handleEmailFormSubmit = async (data: AuthEmailFormData) => {
    setUserEmail(data.email);
    setUserPassword(data.password);
    setSuccessMessage(null);

    const cleanReferralCode = data.referralCode?.trim().toUpperCase();
    const ok = await registerWithEmail({
      email: data.email,
      password: data.password,
      fullName: data.fullName ?? '',
      ...(cleanReferralCode ? { referralCode: cleanReferralCode } : {}),
    });

    if (ok) {
      setStep('otp');
      setSuccessMessage('Mã OTP 6 số đã được gửi qua email. Vui lòng nhập để kích hoạt tài khoản.');
    }
  };

  const handleVerifyOtp = async (otp: string) => {
    const targetEmail = pendingEmail ?? userEmail;
    const ok = await verifyRegisterOtp({
      email: targetEmail,
      otp,
    });

    if (ok) {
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
    }
  };

  const handleResendOtp = async () => {
    const targetEmail = pendingEmail ?? userEmail;
    return await resendRegisterOtp({ email: targetEmail });
  };

  const isOtpStep = step === 'otp';

  const otpSubtitle = (
    <span>
      Mã 6 số đã gửi tới{' '}
      <strong className="font-bold text-[#23272D]">{pendingEmail ?? userEmail}</strong> qua email.{' '}
      <button
        type="button"
        onClick={() => {
          setStep('form');
          clearError();
        }}
        className="cursor-pointer font-bold text-[#EF6B5B] underline underline-offset-2 hover:text-[#23272D]"
      >
        Đổi email
      </button>
    </span>
  );

  return (
    <AuthLayoutWrapper
      eyebrow={isOtpStep ? 'BƯỚC 2/3 · XÁC THỰC' : t('signup_eyebrow')}
      title={isOtpStep ? 'Nhập mã GiGi vừa gửi' : t('signup_title')}
      subtitle={isOtpStep ? otpSubtitle : t('signup_subtitle')}
      cardClassName={isOtpStep ? 'max-w-[460px] sm:max-w-[500px]' : 'max-w-[420px]'}
    >
      {isOtpStep ? (
        <AuthOtpForm
          email={pendingEmail ?? userEmail}
          isLoading={isLoading}
          activeError={authErrorMessage}
          onVerify={handleVerifyOtp}
          onResend={handleResendOtp}
          onBack={() => {
            setStep('form');
            clearError();
          }}
        />
      ) : (
        <>
          <h2 className="mb-3 text-center text-lg font-bold tracking-tight text-[#23272D] sm:mb-4 sm:text-xl">
            {t('signup_heading')}
          </h2>

          <AuthEmailForm
            isSignUp={true}
            isLoading={isLoading}
            activeError={authErrorMessage}
            successMessage={successMessage}
            initialReferralCode={initialReferralCode}
            onSubmit={handleEmailFormSubmit}
            onClearError={clearError}
          />

          {/* Đường kẻ phân cách */}
          <div className="relative my-3 flex items-center justify-center sm:my-3.5">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#ECE6DA]" />
            </div>
            <span className="relative bg-white px-3 text-[11px] font-medium text-[#7D828A] sm:px-3.5 sm:text-xs">
              {t('divider_or_quick')}
            </span>
          </div>

          {/* Nút đăng ký nhanh bằng Google */}
          <button
            type="button"
            onClick={() => {
              clearError();
              setSuccessMessage(null);
            }}
            className="flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[#ECE6DA] bg-white px-3 text-xs font-bold text-[#23272D] shadow-xs transition-colors hover:bg-[#FCF9F2] sm:h-11 sm:gap-2.5 sm:text-sm"
          >
            <Image src={googleLogo} alt="Google" width={18} height={18} className="shrink-0" />
            <span>{t('btn_google')}</span>
          </button>

          {/* Chuyển hướng sang route đăng nhập */}
          <div className="mt-3.5 text-center text-xs font-medium text-[#23272D] sm:mt-4 sm:text-sm">
            <span className="text-[#7D828A]">{t('has_account_prompt')} </span>
            <Link
              href="/dang-nhap"
              className="font-bold text-[#D95D4C] underline underline-offset-2 transition-colors hover:text-[#EF6B5B]"
            >
              {t('login_now')}
            </Link>
          </div>
        </>
      )}
    </AuthLayoutWrapper>
  );
};
