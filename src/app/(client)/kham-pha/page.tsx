import { redirect } from 'next/navigation';

/**
 * Điều hướng đường dẫn cũ /kham-pha về khu vực Khám phá theo bộ sưu tập đã gộp vào Trang chủ.
 */
export default function KhamPhaPage(): never {
  redirect('/trang-chu#kham-pha');
}
