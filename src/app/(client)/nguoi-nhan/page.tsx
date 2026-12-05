import type { Metadata } from 'next';
import { UserLayout } from '@/components/user';
import { RecipientForm } from '@/features/recipient/components/RecipientForm';
import { RecipientList } from '@/features/recipient/components/RecipientList';

export function generateMetadata(): Metadata {
  return {
    title: 'Người nhận quà',
    description: 'Quản lý danh sách người nhận quà của bạn.',
  };
}

export default function RecipientsPage() {
  return (
    <UserLayout activeNav="recipients">
      <div className="mx-auto w-full max-w-6xl space-y-6 px-4 py-6 pb-20 sm:px-6">
        <header className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight text-[#23272D] sm:text-3xl">
            Hồ sơ người nhận quà
          </h1>
          <p className="text-sm text-[#7D828A]">
            Lưu lại sở thích, ngân sách và những điều cần tránh để GiGi gợi ý chuẩn gu cho từng
            người.
          </p>
        </header>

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
