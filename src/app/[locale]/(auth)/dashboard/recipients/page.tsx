/**
 * Trang Dashboard: Quản lý Người Nhận Quà.
 *
 * Server component — sử dụng setRequestLocale để kích hoạt đa ngôn ngữ.
 * Layout (navigation, sidebar) được kế thừa từ dashboard/layout.tsx.
 *
 * Render hai client components:
 * - RecipientForm: Form tạo người nhận mới
 * - RecipientList: Danh sách người nhận
 */

import type { Metadata } from 'next';
import { getTranslations, setRequestLocale } from 'next-intl/server';
import { RecipientForm } from '@/features/recipient/components/RecipientForm';
import { RecipientList } from '@/features/recipient/components/RecipientList';

type RecipientsPageProps = {
  params: Promise<{ locale: string }>;
};

/**
 * Metadata động theo ngôn ngữ hiện tại.
 *
 * @param props - Page props chứa promise params locale.
 * @returns Metadata chứa title và description.
 */
export async function generateMetadata(props: RecipientsPageProps): Promise<Metadata> {
  const { locale } = await props.params;
  const t = await getTranslations({ locale, namespace: 'RecipientPage' });

  return {
    title: t('meta_title'),
    description: t('meta_description'),
  };
}

/**
 * Trang quản lý danh sách người nhận quà.
 *
 * @param props - Page props chứa promise params locale.
 * @returns Layout 2 cột responsive form và danh sách.
 */
export default async function RecipientsPage(props: RecipientsPageProps) {
  const { locale } = await props.params;
  // Kích hoạt locale cho server component — bắt buộc với next-intl
  setRequestLocale(locale);

  return (
    <div className="space-y-6 py-6">
      {/* Layout 2 cột trên desktop, 1 cột trên mobile */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Cột trái: Form tạo mới (1/3 width trên desktop) */}
        <div className="lg:col-span-1">
          <RecipientForm />
        </div>

        {/* Cột phải: Danh sách người nhận (2/3 width trên desktop) */}
        <div className="lg:col-span-2">
          <RecipientList />
        </div>
      </div>
    </div>
  );
}
