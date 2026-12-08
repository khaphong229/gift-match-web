import { redirect } from 'next/navigation';

/**
 * Chuyển hướng đường dẫn `/dashboard` cũ sang trang chủ người dùng `/trang-chu`.
 */
export default function DashboardPage(): never {
  redirect('/trang-chu');
}
