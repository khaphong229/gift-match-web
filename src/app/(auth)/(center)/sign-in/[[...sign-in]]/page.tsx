import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { GiftMatchAuthCard } from '@/features/auth/components';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('SignIn');

  return {
    title: t('meta_title'),
    description: t('meta_description'),
  };
}

// GiftMatch Sign In Page matching Auth-Login-cds9.html and Auth-OTP-lg14.html.
export default function SignInPage() {
  return <GiftMatchAuthCard initialMode="sign-in" />;
}
