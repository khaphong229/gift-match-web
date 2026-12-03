/**
 * Component AuthGuard: Lớp bảo vệ trang phía Client.
 *
 * Đảm bảo người dùng bắt buộc phải đăng nhập trước khi có thể xem nội dung
 * các trang thuộc UserLayout (/trang-chu, /nguoi-nhan, /lich, /vi-xu, /danh-sach-uoc).
 * Nếu chưa đăng nhập, tự động chuyển hướng ngay về /dang-nhap.
 */

'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useSyncExternalStore } from 'react';
import { BrandLoadingScreen } from '@/components/ui/BrandLoadingScreen';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { getAuthCookie } from '@/libs/AuthCookie';

/* oxlint-disable eslint/no-empty-function */
const emptySubscribe = () => () => {};

export const AuthGuard = (props: { children: React.ReactNode }) => {
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const isMounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const hasToken =
    typeof window === 'undefined'
      ? false
      : Boolean(getAuthCookie() ?? localStorage.getItem('token'));

  const isAllowed = isAuthenticated || hasToken;

  useEffect(() => {
    if (isMounted && !isAllowed) {
      router.replace('/dang-nhap');
    }
  }, [isMounted, isAllowed, router]);

  // Trong lúc đợi client mount hoặc chưa có token xác thực, hiển thị spinner chờ
  if (!isMounted || !isAllowed) {
    return <BrandLoadingScreen tone="client" message="Đang kiểm tra quyền truy cập" />;
  }

  return <div className="contents">{props.children}</div>;
};
