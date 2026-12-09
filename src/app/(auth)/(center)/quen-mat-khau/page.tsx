import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ForgotPasswordCard } from '@/features/auth/components';
import { buildPageMetadata } from '@/utils/Seo';

export function generateMetadata(): Metadata {
  return buildPageMetadata({
    title: 'Quên mật khẩu',
    description: 'Khôi phục mật khẩu tài khoản GiftMatch của bạn.',
    path: '/quen-mat-khau',
    noIndex: true,
  });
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
