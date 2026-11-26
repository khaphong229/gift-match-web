/**
 * Trang Gợi Ý Quà Tặng Thông Minh (/goi-y-qua).
 *
 * Tích hợp toàn diện luồng matching (M04) theo chuẩn Feature-based:
 * - Khớp 100% đặc tả và trải nghiệm từ GiftMatch_MVP_v1_HTML
 * - Màn GiGi hỏi -> GiGi đang chọn quà -> Kết quả gợi ý -> Bộ lọc
 */

import type { Metadata } from 'next';
import { getTranslations } from 'next-intl/server';
import { UserLayout } from '@/components/user';
import { MatchingContainer } from '@/features/matching/components';

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations('MatchingPage');

  return {
    title: t('meta_title'),
    description: t('meta_description'),
  };
}

export default function GoiYQuaPage() {
  return (
    <UserLayout activeNav="gift">
      <MatchingContainer />
    </UserLayout>
  );
}
