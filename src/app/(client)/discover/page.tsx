import { redirect } from 'next/navigation';

/**
 * Điều hướng đường dẫn cũ /discover về khu vực Khám phá theo bộ sưu tập đã gộp vào Trang chủ.
 */
export default function DiscoverPage(): never {
  redirect('/trang-chu#kham-pha');
}
