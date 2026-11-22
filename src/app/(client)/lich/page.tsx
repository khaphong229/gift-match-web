import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { UserLayout } from '@/components/user';
import { CalendarPageClient } from '@/features/calendar/components/CalendarPageClient';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('CalendarPage');

  return {
    title: t('meta_title'),
    description: t('meta_description'),
  };
}

export default async function CalendarPage() {
  return (
    <UserLayout activeNav="calendar" showFooter>
      <CalendarPageClient />
    </UserLayout>
  );
}
