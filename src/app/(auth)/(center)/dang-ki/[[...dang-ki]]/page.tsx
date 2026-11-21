import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { SignUpCard } from '@/features/auth/components';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('SignUp');

  return {
    title: t('meta_title'),
    description: t('meta_description'),
  };
}

// Trang Đăng kí GiftMatch (hỗ trợ alias route /dang-ki).
export default function DangKiPage() {
  return <SignUpCard />;
}
