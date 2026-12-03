import type { Metadata } from 'next';
import { SignInCard } from '@/features/auth/components';

export function generateMetadata(): Metadata {
  return {
    title: 'Đăng nhập',
    description: 'Đăng nhập nhanh vào tài khoản GiftMatch của bạn.',
  };
}

// Trang Đăng nhập GiftMatch.
export default function SignInPage() {
  return <SignInCard />;
}
