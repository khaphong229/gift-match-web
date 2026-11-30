import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { Suspense } from 'react';
import { PasswordChangeCard } from '@/features/auth/components';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('PasswordChangePage');

  return {
    title: t('meta_title'),
    description: t('meta_description'),
  };
}

// Trang Đặt lại mật khẩu GiftMatch (PasswordChangePage tại route /password-change).
export default function PasswordChangePage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-dvh w-full items-center justify-center bg-[#f7f5f0]">
          <div className="h-8 w-8 animate-spin rounded-full border-3 border-[#0b6b5d] border-t-transparent" />
        </div>
      }
    >
      <PasswordChangeCard />
    </Suspense>
  );
}
