/**
 * Component SignInCard: Thẻ đăng nhập tài khoản GiftMatch chuyên biệt.
 */

'use client';

import { googleLogo } from '@assets';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { useState } from 'react';
import { Toast } from '@/components/ui';
import { useAuth } from '@/features/auth/hooks/useAuth';
import type { ApiUserEntity } from '@/features/auth/types';
import { Link, useRouter } from '@/libs/I18nNavigation';
import type { AuthEmailFormData } from './AuthEmailForm';
import { AuthEmailForm } from './AuthEmailForm';
import { AuthLayoutWrapper } from './AuthLayoutWrapper';

type ToastState = {
  isOpen: boolean;
  title: string;
  message: string;
};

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

/**
 * Thẻ xác thực đăng nhập người dùng.
 *
 * @returns Component giao diện đăng nhập GiftMatch.
 */
export const SignInCard = () => {
  const t = useTranslations('AuthPage');
  const router = useRouter();
  const { loginWithEmail, status, errorMessage: authErrorMessage, clearError } = useAuth();

  const [toast, setToast] = useState<ToastState | null>(null);

  const isLoading = status === 'loading' || Boolean(toast?.isOpen);

  const handleEmailFormSubmit = async (data: AuthEmailFormData) => {
    const result = await loginWithEmail({
      email: data.email,
      password: data.password,
    });

    if (result.success) {
      const userName = resolveWelcomeName(result.user);
      const title = result.message ?? 'Đăng nhập thành công';
      const message =
        userName.length > 0
          ? `Chào mừng bạn quay trở lại, ${userName}!`
          : 'Chào mừng bạn quay trở lại với GiftMatch!';

      setToast({
        isOpen: true,
        title,
        message,
      });

      if (typeof window !== 'undefined') {
        sessionStorage.setItem(
          'giftmatch_toast',
          JSON.stringify({
            title,
            message,
            variant: 'success',
          }),
        );
      }

      setTimeout(() => {
        router.push('/trang-chu');
      }, 1200);
    }
  };

  return (
    <>
      <Toast
        isOpen={Boolean(toast?.isOpen)}
        variant="success"
        title={toast?.title}
        message={toast?.message}
        onClose={() => {
          setToast(null);
        }}
      />

      <AuthLayoutWrapper
        eyebrow={t('login_eyebrow')}
        title={t('login_title')}
        subtitle={t('login_subtitle')}
      >
        <h2 className="mb-3 text-center text-lg font-bold tracking-tight text-[#23272D] sm:mb-4 sm:text-xl">
          {t('login_heading')}
        </h2>

        <AuthEmailForm
          isSignUp={false}
          isLoading={isLoading}
          activeError={authErrorMessage}
          successMessage={toast?.isOpen ? (toast.title ?? 'Đăng nhập thành công') : null}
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

        {/* Nút đăng nhập nhanh bằng Google */}
        <button
          type="button"
          onClick={clearError}
          className="flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-full border border-[#ECE6DA] bg-white px-3 text-xs font-bold text-[#23272D] shadow-xs transition-colors hover:bg-[#FCF9F2] sm:h-11 sm:gap-2.5 sm:text-sm"
        >
          <Image src={googleLogo} alt="Google" width={18} height={18} className="shrink-0" />
          <span>{t('btn_google')}</span>
        </button>

        <div className="mt-3.5 text-center text-xs font-medium text-[#23272D] sm:mt-4 sm:text-sm">
          <span className="text-[#7D828A]">{t('no_account_prompt')} </span>
          <Link
            href="/dang-ky"
            className="font-bold text-[#D95D4C] underline underline-offset-2 transition-colors hover:text-[#EF6B5B]"
          >
            {t('register_now')}
          </Link>
        </div>
      </AuthLayoutWrapper>
    </>
  );
};
