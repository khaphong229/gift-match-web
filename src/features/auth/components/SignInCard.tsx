/**
 * Component SignInCard: Thẻ đăng nhập tài khoản GiftMatch chuyên biệt.
 */

'use client';

import { facebookLogo, googleLogo } from '@assets';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { Link, useRouter } from '@/libs/I18nNavigation';
import type { AuthEmailFormData } from './AuthEmailForm';
import { AuthEmailForm } from './AuthEmailForm';
import { AuthLayoutWrapper } from './AuthLayoutWrapper';

/**
 * Thẻ xác thực đăng nhập người dùng.
 *
 * @returns Component giao diện đăng nhập GiftMatch.
 */
export const SignInCard = () => {
  const t = useTranslations('AuthPage');
  const router = useRouter();
  const { loginWithEmail, status, errorMessage: authErrorMessage, clearError } = useAuth();

  const isLoading = status === 'loading';

  const handleEmailFormSubmit = async (data: AuthEmailFormData) => {
    const ok = await loginWithEmail({
      email: data.email,
      password: data.password,
    });

    if (ok) {
      router.push('/trang-chu');
    }
  };

  return (
    <AuthLayoutWrapper
      eyebrow={t('login_eyebrow')}
      title={t('login_title')}
      subtitle={t('login_subtitle')}
    >
      <h2 className="mb-5 text-center text-2xl font-bold tracking-tight text-[#1c1f26] sm:text-[26px]">
        {t('login_heading')}
      </h2>

      <AuthEmailForm
        isSignUp={false}
        isLoading={isLoading}
        activeError={authErrorMessage}
        successMessage={null}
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
          onClick={clearError}
          className="flex h-12 w-full cursor-pointer items-center justify-center gap-2.5 rounded-full border border-[#dad6ce] bg-white px-4 text-sm font-bold text-[#1c1f26] shadow-sm transition-colors hover:bg-[#f7f5f0]"
        >
          <Image src={googleLogo} alt="Google" width={20} height={20} className="shrink-0" />
          <span>{t('btn_google')}</span>
        </button>

        <button
          type="button"
          onClick={clearError}
          className="flex h-12 w-full cursor-pointer items-center justify-center gap-2.5 rounded-full border border-[#dad6ce] bg-white px-4 text-sm font-bold text-[#1c1f26] shadow-sm transition-colors hover:bg-[#f7f5f0]"
        >
          <Image src={facebookLogo} alt="Facebook" width={20} height={20} className="shrink-0" />
          <span>{t('btn_facebook')}</span>
        </button>
      </div>

      {/* Chuyển hướng sang route đăng ký */}
      <div className="mt-5 text-center text-sm font-medium text-[#1c1f26]">
        <span className="text-[#5b6170]">{t('no_account_prompt')} </span>
        <Link
          href="/dang-ky"
          className="font-bold text-[#0b6b5d] underline underline-offset-2 transition-colors hover:text-[#085448]"
        >
          {t('register_now')}
        </Link>
      </div>
    </AuthLayoutWrapper>
  );
};
