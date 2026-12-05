import type { Metadata } from 'next';
import { SignUpCard } from '@/features/auth/components';

export function generateMetadata(): Metadata {
  return {
    title: 'Đăng ký',
    description: 'Tạo tài khoản GiftMatch nhanh chóng để lưu hồ sơ người nhận và lịch nhắc quà.',
  };
}

// Trang Đăng kí GiftMatch (hỗ trợ alias route /dang-ki).
export default function DangKiPage() {
  return <SignUpCard />;
}
