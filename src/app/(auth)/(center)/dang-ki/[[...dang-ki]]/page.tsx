import type { Metadata } from 'next';
import { SignUpCard } from '@/features/auth/components';
import { buildPageMetadata } from '@/utils/Seo';

export function generateMetadata(): Metadata {
  return buildPageMetadata({
    title: 'Đăng ký',
    description: 'Tạo tài khoản GiftMatch nhanh chóng để lưu hồ sơ người nhận và lịch nhắc quà.',
    path: '/dang-ky',
  });
}

// Trang Đăng kí GiftMatch (hỗ trợ alias route /dang-ki).
export default function DangKiPage() {
  return <SignUpCard />;
}
