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
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-[#F7F5F0]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-8 w-8 animate-spin rounded-full border-3 border-[#0E7C6B] border-t-transparent" />
          <span className="text-xs font-semibold text-[#5B6170]">
            Đang kiểm tra quyền truy cập...
          </span>
        </div>
      </div>
    );
  }

  return <div className="contents">{props.children}</div>;
};
