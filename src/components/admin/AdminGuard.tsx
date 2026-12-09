'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useSyncExternalStore } from 'react';
import { AppIcon } from '@/components/icons';
import { Badge, Button, Card } from '@/components/ui';
import { BrandLoadingScreen } from '@/components/ui/BrandLoadingScreen';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { getAuthCookie } from '@/libs/AuthCookie';

// oxlint-disable eslint/no-empty-function
const emptySubscribe = () => () => {};

export type AdminGuardProps = {
  children: React.ReactNode;
  /**
   * Cờ cho phép bỏ qua kiểm tra auth trong môi trường test (Vitest browser test).
   */
  skipAuthCheck?: boolean;
};

/**
 * Component AdminGuard: Lớp bảo vệ nghiêm ngặt cho toàn bộ phân hệ Quản trị (Admin).
 *
 * 1. Chưa đăng nhập: Tự động điều hướng về /dang-nhap?redirect=/admin
 * 2. Đã đăng nhập nhưng không phải Admin: Hiển thị màn hình 403 Quyền truy cập bị từ chối
 * 3. Đã đăng nhập với quyền Admin: Render nội dung children bình thường
 *
 * @param props - Children và các tuỳ chọn bảo vệ.
 * @param props.children - Nội dung được bảo vệ.
 * @param props.skipAuthCheck - Bỏ qua xác thực auth trong test.
 * @returns Component bảo vệ layout Admin.
 */
export const AdminGuard = ({ children, skipAuthCheck = false }: AdminGuardProps) => {
  const router = useRouter();
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const isMounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const hasToken =
    typeof window === 'undefined'
      ? false
      : Boolean(getAuthCookie() ?? localStorage.getItem('token'));

  const isUserAuthenticated = isAuthenticated || hasToken;

  useEffect(() => {
    if (skipAuthCheck) {
      return;
    }
    if (isMounted && !isUserAuthenticated) {
      router.replace('/dang-nhap?redirect=/admin');
    }
  }, [isMounted, isUserAuthenticated, router, skipAuthCheck]);

  if (skipAuthCheck) {
    return <div className="contents">{children}</div>;
  }

  // Chờ client hydrate hoặc chưa xác thực
  if (!isMounted || !isUserAuthenticated) {
    return <BrandLoadingScreen tone="admin" message="Đang xác thực quyền Quản trị viên" />;
  }

  // Đã đăng nhập nhưng tài khoản KHÔNG CÓ quyền Admin
  if (!isAdmin) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-gm-canvas p-4">
        <Card padding="lg" radius="lg" className="w-full max-w-md text-center shadow-gm-modal">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gm-error-soft text-gm-error">
            <AppIcon name="lock" size={26} />
          </div>

          <div className="mt-4 flex justify-center">
            <Badge variant="error">403 · Không có quyền truy cập</Badge>
          </div>

          <h2 className="mt-3 text-xl font-extrabold text-gm-ink">
            Yêu cầu tài khoản Quản trị viên
          </h2>

          <p className="mt-2 text-xs leading-relaxed text-gm-ink-muted">
            Phân hệ Quản trị (Admin) chỉ dành riêng cho tài khoản có quyền Admin. Tài khoản hiện tại{' '}
            <strong className="text-gm-ink">
              {user?.email?.length ? user.email : 'người dùng thông thường'}
            </strong>{' '}
            không được cấp quyền truy cập khu vực này.
          </p>

          <div className="mt-6 flex flex-col gap-2.5">
            <Button
              variant="primary"
              size="md"
              fullWidth
              onClick={() => {
                router.push('/trang-chu');
              }}
            >
              Về Trang chủ người dùng
            </Button>

            <Button
              variant="secondary"
              size="md"
              fullWidth
              className="h-auto! min-h-11 py-2.5 text-center leading-snug whitespace-normal!"
              onClick={() => {
                logout();
                router.push('/dang-nhap?redirect=/admin');
              }}
            >
              Đăng xuất &amp; Đăng nhập bằng tài khoản Admin
            </Button>
          </div>
        </Card>
      </div>
    );
  }

  return <div className="contents">{children}</div>;
};
