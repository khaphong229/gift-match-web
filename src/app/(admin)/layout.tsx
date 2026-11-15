import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { AdminLayout } from '@/components/admin';

/**
 * Generates shared metadata once for all authenticated Admin Portal routes.
 *
 * @returns Localized metadata object for Admin routes.
 */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('AdminDashboardPage');

  return {
    title: t('meta_title'),
    description: t('meta_description'),
  };
}

/**
 * Wraps all `/admin/*` screens inside the shared `AdminLayout` shell.
 *
 * @param props - Route children rendered inside the Admin Portal layout.
 * @returns Root Admin layout wrapper.
 */
export default function RootAdminLayout(props: { children: React.ReactNode }) {
  return <AdminLayout>{props.children}</AdminLayout>;
}
