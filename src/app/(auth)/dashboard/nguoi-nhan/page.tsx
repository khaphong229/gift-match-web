/**
 * Trang Dashboard: Quản lý Người Nhận Quà.
 *
 * Server component. Layout (navigation, sidebar) được kế thừa từ dashboard/layout.tsx.
 *
 * Render hai client components:
 * - RecipientForm: Form tạo người nhận mới
 * - RecipientList: Danh sách người nhận
 */

import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { RecipientForm } from '@/features/recipient/components/RecipientForm';
import { RecipientList } from '@/features/recipient/components/RecipientList';

/**
 * Metadata cho trang Quản lý Người nhận.
 *
 * @returns Metadata chứa title và description.
 */
export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('RecipientPage');

  return {
    title: t('meta_title'),
    description: t('meta_description'),
  };
}

/**
 * Trang quản lý danh sách người nhận quà.
 *
 * @returns Layout 2 cột responsive form và danh sách.
 */
export default function RecipientsPage() {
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
