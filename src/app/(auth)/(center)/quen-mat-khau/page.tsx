import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';
import { ForgotPasswordCard } from '@/features/auth/components';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('ForgotPasswordPage');

  return {
    title: t('meta_title'),
    description: t('meta_description'),
  };
}

// Trang Quên mật khẩu GiftMatch (ForgotPasswordPage tại route /quen-mat-khau).
export default function ForgotPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh w-full items-center justify-center bg-[#f7f5f0]">
          <div className="h-8 w-8 animate-spin rounded-full border-3 border-[#0b6b5d] border-t-transparent" />
        </div>
      }
    >
      <ForgotPasswordCard />
    </Suspense>
  );
}
