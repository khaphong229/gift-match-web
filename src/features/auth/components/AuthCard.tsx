/**
 * Component AuthCard: Khung đăng nhập và đăng ký đồng bộ giao diện GiftMatch.
 */

'use client';

import { facebookLogo, gigiDefault, googleLogo } from '@assets';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { useState } from 'react';
import { GigiMark } from '@/components/icons';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { Link, useRouter } from '@/libs/I18nNavigation';
import type { AuthEmailFormData } from './AuthEmailForm';
import { AuthEmailForm } from './AuthEmailForm';
import { AuthOtpForm } from './AuthOtpForm';

/**
 * Thẻ xác thực đăng nhập và đăng ký người dùng.
 *
 * @param props - Thuộc tính component.
 * @param props.initialMode - Chế độ hiển thị ban đầu: "sign-in" hoặc "sign-up".
 * @returns Component thẻ xác thực React.
 */
export const AuthCard = (props: { initialMode?: 'sign-in' | 'sign-up' }) => {
  const t = useTranslations('AuthPage');
  const router = useRouter();
  const {
    loginWithEmail,
    registerWithEmail,
    verifyRegisterOtp,
    resendRegisterOtp,
    pendingEmail,
    status,
    errorMessage: authErrorMessage,
    clearError,
  } = useAuth();

  const [mode, setMode] = useState<'sign-in' | 'sign-up'>(props.initialMode ?? 'sign-in');
  const [step, setStep] = useState<'form' | 'otp'>('form');
  const [userEmail, setUserEmail] = useState('');
  const [userPassword, setUserPassword] = useState('');
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const isSignUp = mode === 'sign-up';
  const isLoading = status === 'loading';

  // Xử lý submit form Email
  const handleEmailFormSubmit = async (data: AuthEmailFormData) => {
    setUserEmail(data.email);
    setUserPassword(data.password);
    setSuccessMessage(null);

    if (isSignUp) {
      const ok = await registerWithEmail({
        email: data.email,
        password: data.password,
        firstName: data.firstName ?? '',
        lastName: data.lastName ?? '',
      });

      if (ok) {
        setStep('otp');
        setSuccessMessage(
          'Mã OTP 6 số đã được gửi qua email. Vui lòng nhập để kích hoạt tài khoản.',
        );
      }
      return;
    }

    const ok = await loginWithEmail({
      email: data.email,
      password: data.password,
    });

    if (ok) {
      router.push('/trang-chu');
    }
  };

  // Xác thực OTP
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
        setMode('sign-in');
        setStep('form');
        setSuccessMessage('Kích hoạt tài khoản thành công! Vui lòng đăng nhập.');
      }
    }
  };

  // Gửi lại OTP
  const handleResendOtp = async () => {
    const targetEmail = pendingEmail ?? userEmail;
    return await resendRegisterOtp({ email: targetEmail });
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-x-hidden bg-gradient-to-b from-[#eef2f1] via-[#f3f1ec] to-[#f7f5f0] font-sans text-[#1c1f26]">
      {/* Hình nền minh họa lễ hội */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 h-full w-full bg-[url('/assets/auth-bg.svg')] bg-cover bg-bottom bg-no-repeat"
      />

      {/* Header đầu trang với Logo GiftMatch */}
      <header className="absolute top-0 right-0 left-0 z-20 mx-auto flex w-full max-w-[1440px] items-center justify-between px-6 py-6 sm:px-12">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 text-2xl font-bold tracking-tight text-[#1c1f26] no-underline transition-opacity hover:opacity-90"
        >
          <GigiMark size={36} />
          <span>
            Gift
            <span className="text-[#0b6b5d]">Match</span>
          </span>
        </Link>
      </header>

      {/* Khu vực xác thực trung tâm căn giữa màn hình */}
      <section className="relative z-10 mx-auto flex min-h-screen w-full max-w-[1440px] flex-1 flex-col items-center justify-center px-4 py-20 sm:px-6">
        <div className="relative flex w-full flex-col items-center gap-5 sm:gap-6">
          {/* Tiêu đề với huy hiệu nổi */}
          <div className="relative flex flex-col items-center gap-2 text-center">
            <div
              aria-hidden="true"
              className="absolute -top-1.5 -left-24 hidden rounded-[22px_22px_22px_6px] border border-[#dad6ce] bg-[#f2b544] px-4 py-2 text-base leading-6 font-bold text-[#1c1f26] shadow-[0_1px_2px_rgba(28,31,38,0.06),0_4px_14px_rgba(28,31,38,0.06)] md:block lg:-left-28"
            >
              {t('badge_welcome')}
            </div>

            <div
              aria-hidden="true"
              className="absolute -top-1.5 -right-28 hidden rounded-[22px_22px_6px_22px] border border-[#dad6ce] bg-[#4f5bd5] px-4 py-2 text-base leading-6 font-bold text-white shadow-[0_1px_2px_rgba(28,31,38,0.06),0_4px_14px_rgba(28,31,38,0.06)] md:block lg:-right-32"
            >
              {t('badge_birthday')}
            </div>

            <div className="text-xs font-bold tracking-[0.1em] text-[#0b6b5d] uppercase">
              {step === 'otp' ? 'XÁC THỰC EMAIL' : t('login_eyebrow')}
            </div>

            <h1 className="text-3xl font-bold tracking-tight text-[#1c1f26] sm:text-4xl sm:leading-tight lg:text-[40px]">
              {step === 'otp' ? 'Kích hoạt tài khoản' : 'Mở hộp quà của bạn\ntrong 5 giây'}
            </h1>

            <p className="max-w-[460px] text-xs font-medium text-[#5b6170] sm:text-sm">
              {step === 'otp'
                ? 'Nhập mã OTP 6 số để hoàn tất kích hoạt tài khoản'
                : t('login_subtitle')}
            </p>
          </div>

          {/* Khung Card xác thực chính */}
          <div className="relative flex w-full max-w-[440px] flex-col rounded-[32px] border border-[#dad6ce] bg-white p-6 shadow-[0_12px_36px_rgba(28,31,38,0.08)] sm:p-8">
            {step === 'otp' ? (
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
                  {isSignUp ? t('signup_heading') : t('login_heading')}
                </h2>

                <AuthEmailForm
                  isSignUp={isSignUp}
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

                {/* Nút đăng nhập mạng xã hội */}
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => {
                      clearError();
                      setSuccessMessage(null);
                    }}
                    className="flex h-12 w-full cursor-pointer items-center justify-center gap-2.5 rounded-full border border-[#dad6ce] bg-white px-4 text-sm font-bold text-[#1c1f26] shadow-sm transition-colors hover:bg-[#f7f5f0]"
                  >
                    <Image
                      src={googleLogo}
                      alt="Google"
                      width={20}
                      height={20}
                      className="shrink-0"
                    />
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

                {/* Chuyển đổi giữa Đăng nhập và Đăng ký */}
                <div className="mt-5 text-center text-sm font-medium text-[#1c1f26]">
                  {isSignUp ? (
                    <>
                      <span className="text-[#5b6170]">{t('has_account_prompt')} </span>
                      <Link
                        href="/dang-nhap"
                        onClick={(e) => {
                          e.preventDefault();
                          setMode('sign-in');
                          setStep('form');
                          setSuccessMessage(null);
                          clearError();
                        }}
                        className="font-bold text-[#0b6b5d] underline underline-offset-2 transition-colors hover:text-[#085448]"
                      >
                        {t('login_now')}
                      </Link>
                    </>
                  ) : (
                    <>
                      <span className="text-[#5b6170]">{t('no_account_prompt')} </span>
                      <Link
                        href="/dang-ky"
                        onClick={(e) => {
                          e.preventDefault();
                          setMode('sign-up');
                          setStep('form');
                          setSuccessMessage(null);
                          clearError();
                        }}
                        className="font-bold text-[#0b6b5d] underline underline-offset-2 transition-colors hover:text-[#085448]"
                      >
                        {t('register_now')}
                      </Link>
                    </>
                  )}
                </div>
              </>
            )}
          </div>
        </div>

        {/* Linh vật GiGi trang trí */}
        <aside
          aria-hidden="true"
          className="pointer-events-none absolute bottom-4 left-4 z-10 hidden sm:bottom-6 sm:left-8 md:block lg:bottom-8 lg:left-12 xl:left-16"
        >
          <Image
            src={gigiDefault}
            alt="GiGi Mascot"
            width={170}
            height={170}
            className="w-[120px] drop-shadow-md sm:w-[140px] lg:w-[160px]"
          />
        </aside>
      </section>
    </div>
  );
};
