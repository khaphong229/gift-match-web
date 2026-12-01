import { SignOutButton } from '@clerk/nextjs';
import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import Link from 'next/link';
import { BaseTemplate } from '@/templates/BaseTemplate';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('DashboardLayout');

  return {
    title: t('meta_title'),
    description: t('meta_description'),
  };
}

export default async function DashboardLayout(props: { children: React.ReactNode }) {
  const t = await getTranslations('DashboardLayout');

  return (
    <BaseTemplate
      leftNav={
        <>
          <li>
            <Link href="/dashboard/" className="border-none text-[#7D828A] hover:text-[#23272D]">
              {t('dashboard_link')}
            </Link>
          </li>
          <li>
            <Link
              href="/dashboard/nguoi-nhan/"
              className="border-none text-[#7D828A] hover:text-[#23272D]"
            >
              {t('recipients_link')}
            </Link>
          </li>
          <li>
            <Link
              href="/dashboard/user-profile/"
              className="border-none text-[#7D828A] hover:text-[#23272D]"
            >
              {t('user_profile_link')}
            </Link>
          </li>
        </>
      }
      rightNav={
        <li>
          <SignOutButton>
            <button className="border-none text-[#7D828A] hover:text-[#23272D]" type="button">
              {t('sign_out')}
            </button>
          </SignOutButton>
        </li>
      }
    >
      {props.children}
    </BaseTemplate>
  );
}
