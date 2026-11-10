/**
 * Component AuthCard: Khung đăng nhập và đăng ký đồng bộ giao diện GiftMatch.
 */

'use client';

import { facebookLogo, gigiDefault, googleLogo } from '@assets';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { useState } from 'react';
import { ArrowRightIcon, GigiMark } from '@/components/icons';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { Link, useRouter } from '@/libs/I18nNavigation';
import { LoginValidation } from '@/validations/AuthValidation';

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
  const { loginWithEmail, status, errorMessage: authErrorMessage, clearError } = useAuth();

  const [mode, setMode] = useState<'sign-in' | 'sign-up'>(props.initialMode ?? 'sign-in');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [validationError, setValidationError] = useState<string | null>(null);

  const isSignUp = mode === 'sign-up';
  const isLoading = status === 'loading';
  const activeError = validationError ?? authErrorMessage;

  // Xử lý gửi biểu mẫu đăng nhập
  const handleSubmit = async (e: React.SyntheticEvent) => {
    e.preventDefault();
    setValidationError(null);
    clearError();

    const cleanEmail = email.trim();
    const cleanPassword = password.trim();

    // Xác thực dữ liệu đầu vào bằng Zod schema
    const result = LoginValidation.safeParse({
      email: cleanEmail,
      password: cleanPassword,
    });

    if (!result.success) {
      const firstIssue = result.error.issues[0]?.message;
      setValidationError(firstIssue ?? t('error_missing_fields'));
      return;
    }

    if (isSignUp) {
      setValidationError('Tính năng đăng ký đang được phát triển, vui lòng chuyển sang Đăng nhập.');
      return;
    }

    // Gọi API đăng nhập bằng email
    const success = await loginWithEmail({
      email: cleanEmail,
      password: cleanPassword,
    });

    if (success) {
      router.push('/trang-chu');
    }
  };

  // Đăng nhập nhanh qua mạng xã hội
  const handleSocialLogin = (_provider: 'google' | 'facebook') => {
    setValidationError('Tính năng đăng nhập qua mạng xã hội đang được phát triển.');
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-x-hidden bg-gradient-to-b from-[#eef2f1] via-[#f3f1ec] to-[#f7f5f0] font-sans text-[#1c1f26]">
      {/* Hình nền minh họa lễ hội (mây, đèn lồng, hộp quà) */}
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
          {/* Tiêu đề với huy hiệu nổi ("Xin chào!" & "Happy birthday!") */}
          <div className="relative flex flex-col items-center gap-2 text-center">
            {/* Huy hiệu trái: Xin chào! */}
            <div
              aria-hidden="true"
              className="absolute -top-1.5 -left-24 hidden rounded-[22px_22px_22px_6px] border border-[#dad6ce] bg-[#f2b544] px-4 py-2 text-base leading-6 font-bold text-[#1c1f26] shadow-[0_1px_2px_rgba(28,31,38,0.06),0_4px_14px_rgba(28,31,38,0.06)] md:block lg:-left-28"
            >
              {t('badge_welcome')}
            </div>

            {/* Huy hiệu phải: Happy birthday! */}
            <div
              aria-hidden="true"
              className="absolute -top-1.5 -right-28 hidden rounded-[22px_22px_6px_22px] border border-[#dad6ce] bg-[#4f5bd5] px-4 py-2 text-base leading-6 font-bold text-white shadow-[0_1px_2px_rgba(28,31,38,0.06),0_4px_14px_rgba(28,31,38,0.06)] md:block lg:-right-32"
            >
              {t('badge_birthday')}
            </div>

            {/* Dòng chữ phụ trên tiêu đề */}
            <div className="text-xs font-bold tracking-[0.1em] text-[#0b6b5d] uppercase">
              {t('login_eyebrow')}
            </div>

            {/* Tiêu đề chính */}
            <h1 className="text-3xl font-bold tracking-tight text-[#1c1f26] sm:text-4xl sm:leading-tight lg:text-[40px]">
              Mở hộp quà của bạn
              <br />
              trong 5 giây
            </h1>

            {/* Phụ đề */}
            <p className="max-w-[460px] text-xs font-medium text-[#5b6170] sm:text-sm">
              {t('login_subtitle')}
            </p>
          </div>

          {/* Khung Card xác thực chính */}
          <div className="relative flex w-full max-w-[420px] flex-col rounded-[32px] border border-[#dad6ce] bg-white p-6 shadow-[0_12px_36px_rgba(28,31,38,0.08)] sm:p-8">
            {/* Tiêu đề Card */}
            <h2 className="mb-5 text-center text-2xl font-bold tracking-tight text-[#1c1f26] sm:text-[26px]">
              {isSignUp ? t('signup_heading') : t('login_heading')}
            </h2>

            {/* Form Đăng nhập / Đăng ký */}
            <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
              {/* Ô nhập 1: Email */}
              <div className="relative flex items-center">
                <svg
                  className="pointer-events-none absolute left-4.5 text-[#6b7280]"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <circle cx="12" cy="7" r="4" />
                  <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
                </svg>
                <input
                  id="auth-email"
                  name="email"
                  autoComplete="email"
                  suppressHydrationWarning
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (validationError) {
                      setValidationError(null);
                    }
                    if (authErrorMessage) {
                      clearError();
                    }
                  }}
                  placeholder={t('input_identifier_placeholder')}
                  className="h-[50px] w-full rounded-full border border-[#dad6ce] bg-white pr-4 pl-12 text-sm font-medium text-[#1c1f26] placeholder-[#8f8c85] transition-all outline-none focus:border-[#0b6b5d] focus:ring-3 focus:ring-[#0b6b5d]/15"
                />
              </div>

              {/* Ô nhập 2: Mật khẩu */}
              <div className="relative flex items-center">
                <svg
                  className="pointer-events-none absolute left-4.5 text-[#6b7280]"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                  <path d="M7 11V7a5 5 0 0 1 10 0v4" />
                </svg>
                <input
                  id="auth-password"
                  name="password"
                  autoComplete="current-password"
                  suppressHydrationWarning
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (validationError) {
                      setValidationError(null);
                    }
                    if (authErrorMessage) {
                      clearError();
                    }
                  }}
                  placeholder={t('input_password_placeholder')}
                  className="h-[50px] w-full rounded-full border border-[#dad6ce] bg-white pr-12 pl-12 text-sm font-medium text-[#1c1f26] placeholder-[#8f8c85] transition-all outline-none focus:border-[#0b6b5d] focus:ring-3 focus:ring-[#0b6b5d]/15"
                />
                <button
                  type="button"
                  onClick={() => {
                    setShowPassword(!showPassword);
                  }}
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  className="absolute right-4.5 cursor-pointer text-[#6b7280] transition-colors hover:text-[#1c1f26]"
                >
                  {showPassword ? (
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
                      <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
                      <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
                      <line x1="2" x2="22" y1="2" y2="22" />
                    </svg>
                  ) : (
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                      <circle cx="12" cy="12" r="3" />
                    </svg>
                  )}
                </button>
              </div>

              {/* Hàng 3: Ghi nhớ đăng nhập & Quên mật khẩu */}
              <div className="flex items-center justify-between pt-0.5">
                <label className="inline-flex cursor-pointer items-center gap-2 select-none">
                  <input
                    id="auth-remember-me"
                    name="rememberMe"
                    suppressHydrationWarning
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => {
                      setRememberMe(e.target.checked);
                    }}
                    className="peer sr-only"
                  />
                  <div className="flex h-5 w-5 items-center justify-center rounded-md border border-[#dad6ce] bg-white transition-all peer-checked:border-[#0b6b5d] peer-checked:bg-[#0b6b5d]">
                    <svg
                      className="h-3.5 w-3.5 text-white"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="3.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      aria-hidden="true"
                    >
                      <polyline points="20 6 9 17 4 12" />
                    </svg>
                  </div>
                  <span className="text-sm font-semibold text-[#1c1f26]">{t('remember_me')}</span>
                </label>

                <Link
                  href="/dang-nhap"
                  className="text-sm font-semibold text-[#0b6b5d] transition-colors hover:underline"
                >
                  {t('forgot_password')}
                </Link>
              </div>

              {/* Thông báo lỗi xác thực hoặc lỗi từ API */}
              {activeError && (
                <div
                  role="alert"
                  className="flex items-center gap-1.5 pt-0.5 text-xs font-semibold text-[#c2321f]"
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
                  <span>{activeError}</span>
                </div>
              )}

              {/* Nút bấm gửi biểu mẫu chính */}
              <button
                type="submit"
                disabled={isLoading}
                className="mt-1 flex h-[50px] w-full cursor-pointer items-center justify-center gap-2 rounded-full border-0 bg-[#0b6b5d] text-base font-bold text-white shadow-[0_2px_8px_rgba(11,107,93,0.25)] transition-all hover:bg-[#085448] active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isLoading ? (
                  <>
                    <span className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-white border-t-transparent" />
                    <span>{t('btn_logging_in')}</span>
                  </>
                ) : (
                  <>
                    <span>{isSignUp ? t('btn_signup') : t('btn_login')}</span>
                    <ArrowRightIcon size={18} />
                  </>
                )}
              </button>
            </form>

            {/* Đường kẻ phân cách */}
            <div className="relative my-5 flex items-center justify-center">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-[#e5e2dc]" />
              </div>
              <span className="relative bg-white px-3.5 text-xs font-medium text-[#8f8c85]">
                {t('divider_or_quick')}
              </span>
            </div>

            {/* Nút đăng nhập mạng xã hội (Google & Facebook) */}
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  handleSocialLogin('google');
                }}
                className="flex h-12 w-full cursor-pointer items-center justify-center gap-2.5 rounded-full border border-[#dad6ce] bg-white px-4 text-sm font-bold text-[#1c1f26] shadow-sm transition-colors hover:bg-[#f7f5f0]"
              >
                <Image src={googleLogo} alt="Google" width={20} height={20} className="shrink-0" />
                <span>{t('btn_google')}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  handleSocialLogin('facebook');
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

            {/* Liên kết chuyển đổi giữa Đăng nhập và Đăng ký */}
            <div className="mt-5 text-center text-sm font-medium text-[#1c1f26]">
              {isSignUp ? (
                <>
                  <span className="text-[#5b6170]">{t('has_account_prompt')} </span>
                  <Link
                    href="/dang-nhap"
                    onClick={(e) => {
                      e.preventDefault();
                      setMode('sign-in');
                      setValidationError(null);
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
                      setValidationError(null);
                      clearError();
                    }}
                    className="font-bold text-[#0b6b5d] underline underline-offset-2 transition-colors hover:text-[#085448]"
                  >
                    {t('register_now')}
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>

        {/* Linh vật GiGi trang trí ở góc dưới bên trái */}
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
