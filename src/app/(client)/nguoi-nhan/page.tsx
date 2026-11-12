import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { UserLayout } from '@/components/user';
import { RecipientForm } from '@/features/recipient/components/RecipientForm';
import { RecipientList } from '@/features/recipient/components/RecipientList';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('RecipientPage');

  return {
    title: t('meta_title'),
    description: t('meta_description'),
  };
}

export default function RecipientsPage() {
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
