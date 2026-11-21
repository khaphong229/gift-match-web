import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { UserLayout } from '@/components/user';
import { CalendarPageClient } from '@/features/calendar/components/CalendarPageClient';

type CalendarPageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata(props: CalendarPageProps): Promise<Metadata> {
  const { locale } = await props.params;
  const t = await getTranslations({ locale, namespace: 'CalendarPage' });

  return {
    title: t('meta_title'),
    description: t('meta_description'),
  };
}

export default async function DashboardCalendarPage(props: CalendarPageProps) {
  const { locale } = await props.params;
  setRequestLocale(locale);

  return (
    <UserLayout activeNav="calendar" showFooter={false}>
      <CalendarPageClient />
    </UserLayout>
  );
}
