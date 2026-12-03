import { redirect } from 'next/navigation';

/**
 * Chuyển đường dẫn hồ sơ cũ sang trang "Tài khoản của tôi".
 */
export default function UserProfilePage() {
  redirect('/tai-khoan');
}
