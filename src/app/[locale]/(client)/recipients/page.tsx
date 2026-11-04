import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { UserLayout } from '@/components/user';
import { RecipientForm } from '@/features/recipient/components/RecipientForm';
import { RecipientList } from '@/features/recipient/components/RecipientList';

type RecipientsPageProps = {
  params: Promise<{ locale: string }>;
};

export async function generateMetadata(props: RecipientsPageProps): Promise<Metadata> {
  const { locale } = await props.params;
  const t = await getTranslations({ locale, namespace: 'RecipientPage' });

  return {
    title: t('meta_title'),
    description: t('meta_description'),
  };
}

export default async function RecipientsPage(props: RecipientsPageProps) {
  const { locale } = await props.params;
  setRequestLocale(locale);

  return (
    <UserLayout activeNav="recipients">
      <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 pb-20 sm:px-6">
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <aside className="lg:col-span-1">
            <RecipientForm />
          </aside>
          <section className="lg:col-span-2">
            <RecipientList />
          </section>
        </div>
      </div>
    </UserLayout>
  );
}
