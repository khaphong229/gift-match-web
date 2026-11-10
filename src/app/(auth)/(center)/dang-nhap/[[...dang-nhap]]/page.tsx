import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { AuthCard } from '@/features/auth/components';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('SignIn');

  return {
    title: t('meta_title'),
    description: t('meta_description'),
  };
}

// Trang Đăng nhập GiftMatch (khớp giao diện Auth-Login-cds9.html).
export default function SignInPage() {
  return <AuthCard initialMode="sign-in" />;
}
