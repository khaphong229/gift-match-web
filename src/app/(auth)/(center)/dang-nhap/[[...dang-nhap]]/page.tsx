import type { Metadata } from 'next';
import { SignInCard } from '@/features/auth/components';
import { buildPageMetadata } from '@/utils/Seo';

export function generateMetadata(): Metadata {
  return buildPageMetadata({
    title: 'Đăng nhập',
    description: 'Đăng nhập nhanh vào tài khoản GiftMatch của bạn.',
    path: '/dang-nhap',
  });
}

// Trang Đăng nhập GiftMatch.
export default function SignInPage() {
  return <SignInCard />;
}
