import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PasswordChangeCard } from '@/features/auth/components';
import { buildPageMetadata } from '@/utils/Seo';

export function generateMetadata(): Metadata {
  return buildPageMetadata({
    title: 'Đặt lại mật khẩu',
    description: 'Tạo mật khẩu mới cho tài khoản GiftMatch của bạn.',
    path: '/password-change',
    noIndex: true,
  });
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
