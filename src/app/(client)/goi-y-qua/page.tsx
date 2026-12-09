/**
 * Trang Gợi Ý Quà Tặng Thông Minh (/goi-y-qua).
 *
 * Tích hợp toàn diện luồng matching (M04) theo chuẩn Feature-based:
 * - Khớp 100% đặc tả và trải nghiệm từ GiftMatch_MVP_v1_HTML
 * - Màn GiGi hỏi -> GiGi đang chọn quà -> Kết quả gợi ý -> Bộ lọc
 */

import type { Metadata } from 'next';
import { Suspense } from 'react';
import { UserLayout } from '@/components/user';
import { MatchingContainer } from '@/features/matching/components';

export function generateMetadata(): Metadata {
  return {
    title: 'Gợi ý quà tặng chuẩn ý cùng GiGi AI',
    description:
      'Gợi ý quà tặng thông minh dựa trên tính cách, cung mệnh và ngân sách cùng trợ lý GiGi.',
  };
}

export default function GoiYQuaPage() {
  return (
    <UserLayout activeNav="gift">
      <Suspense fallback={null}>
        <MatchingContainer />
      </Suspense>
    </UserLayout>
  );
}
