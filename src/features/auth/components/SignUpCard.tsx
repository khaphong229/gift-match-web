/**
 * Component SignUpCard: Thẻ đăng ký tài khoản GiftMatch chuyên biệt kèm xác thực OTP.
 */

'use client';

import { facebookLogo, googleLogo } from '@assets';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { useState } from 'react';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { Link, useRouter } from '@/libs/I18nNavigation';
import type { AuthEmailFormData } from './AuthEmailForm';
import { AuthEmailForm } from './AuthEmailForm';
import { AuthLayoutWrapper } from './AuthLayoutWrapper';
import { AuthOtpForm } from './AuthOtpForm';

/**
 * Thẻ xác thực đăng ký người dùng mới.
 *
 * @returns Component giao diện đăng ký GiftMatch kèm bước OTP.
 */
export const SignUpCard = () => {
  const t = useTranslations('AuthPage');
  const router = useRouter();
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

  const handleEmailFormSubmit = async (data: AuthEmailFormData) => {
    setUserEmail(data.email);
    setUserPassword(data.password);
    setSuccessMessage(null);

    const ok = await registerWithEmail({
      email: data.email,
      password: data.password,
      firstName: data.firstName ?? '',
      lastName: data.lastName ?? '',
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
      const loginOk = await loginWithEmail({
        email: targetEmail,
        password: userPassword,
      });

      if (loginOk) {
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

  return (
    <AuthLayoutWrapper
      eyebrow={isOtpStep ? t('otp_eyebrow') : t('signup_eyebrow')}
      title={isOtpStep ? t('otp_heading') : t('signup_title')}
      subtitle={isOtpStep ? t('otp_subtitle') : t('signup_subtitle')}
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
          <h2 className="mb-5 text-center text-2xl font-bold tracking-tight text-[#1c1f26] sm:text-[26px]">
            {t('signup_heading')}
          </h2>

          <AuthEmailForm
            isSignUp={true}
            isLoading={isLoading}
            activeError={authErrorMessage}
            successMessage={successMessage}
            onSubmit={handleEmailFormSubmit}
            onClearError={clearError}
          />

          {/* Đường kẻ phân cách */}
          <div className="relative my-5 flex items-center justify-center">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-[#e5e2dc]" />
            </div>
            <span className="relative bg-white px-3.5 text-xs font-medium text-[#8f8c85]">
              {t('divider_or_quick')}
            </span>
          </div>

          {/* Nút đăng ký nhanh bằng mạng xã hội */}
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => {
                clearError();
                setSuccessMessage(null);
              }}
              className="flex h-12 w-full cursor-pointer items-center justify-center gap-2.5 rounded-full border border-[#dad6ce] bg-white px-4 text-sm font-bold text-[#1c1f26] shadow-sm transition-colors hover:bg-[#f7f5f0]"
            >
              <Image src={googleLogo} alt="Google" width={20} height={20} className="shrink-0" />
              <span>{t('btn_google')}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                clearError();
                setSuccessMessage(null);
              }}
              className="flex h-12 w-full cursor-pointer items-center justify-center gap-2.5 rounded-full border border-[#dad6ce] bg-white px-4 text-sm font-bold text-[#1c1f26] shadow-sm transition-colors hover:bg-[#f7f5f0]"
            >
              <Image
                src={facebookLogo}
                alt="Facebook"
                width={20}
                height={20}
                className="shrink-0"
              />
              <span>{t('btn_facebook')}</span>
            </button>
          </div>

          {/* Chuyển hướng sang route đăng nhập */}
          <div className="mt-5 text-center text-sm font-medium text-[#1c1f26]">
            <span className="text-[#5b6170]">{t('has_account_prompt')} </span>
            <Link
              href="/dang-nhap"
              className="font-bold text-[#0b6b5d] underline underline-offset-2 transition-colors hover:text-[#085448]"
            >
              {t('login_now')}
            </Link>
          </div>
        </>
      )}
    </AuthLayoutWrapper>
  );
};
