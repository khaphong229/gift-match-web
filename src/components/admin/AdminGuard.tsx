'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useSyncExternalStore } from 'react';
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
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-[#F4F2EB]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-9 w-9 animate-spin rounded-full border-3 border-[#0E7C6B] border-t-transparent" />
          <span className="text-xs font-semibold text-[#5B6170]">
            Đang xác thực quyền Quản trị viên...
          </span>
        </div>
      </div>
    );
  }

  // Đã đăng nhập nhưng tài khoản KHÔNG CÓ quyền Admin
  if (!isAdmin) {
    return (
      <div className="flex min-h-screen w-full items-center justify-center bg-[#F4F2EB] p-4">
        <div className="w-full max-w-md rounded-3xl border border-[#DAD6CE] bg-white p-6 text-center shadow-xl sm:p-8">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-[#FEECEC] text-[#E5484D]">
            <svg
              className="h-8 w-8"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth="2"
              stroke="currentColor"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M16.5 10.5V6.75a4.5 4.5 0 1 0-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 0 0 2.25-2.25v-6.75a2.25 2.25 0 0 0-2.25-2.25H6.75a2.25 2.25 0 0 0-2.25 2.25v6.75a2.25 2.25 0 0 0 2.25 2.25Z"
              />
            </svg>
          </div>

          <span className="mt-4 inline-block rounded-full bg-[#FEECEC] px-3 py-1 text-xs font-black text-[#E5484D]">
            403 - KHÔNG CÓ QUYỀN TRUY CẬP
          </span>

          <h2 className="mt-2 text-xl font-black text-[#1C1F26]">
            Yêu cầu tài khoản Quản trị viên
          </h2>

          <p className="mt-2 text-xs leading-relaxed text-[#5B6170]">
            Phân hệ Quản trị (Admin) chỉ dành riêng cho tài khoản có quyền Admin. Tài khoản hiện tại{' '}
            <strong className="text-[#1C1F26]">
              {user?.email?.length ? user.email : 'người dùng thông thường'}
            </strong>{' '}
            không được cấp quyền truy cập khu vực này.
          </p>

          <div className="mt-6 flex flex-col gap-2.5">
            <Link
              href="/trang-chu"
              className="flex h-11 w-full items-center justify-center rounded-full bg-[#0E7C6B] text-sm font-bold text-white shadow-sm transition-colors hover:bg-[#0A5F52]"
            >
              Về Trang chủ người dùng
            </Link>

            <button
              type="button"
              onClick={() => {
                logout();
                router.push('/dang-nhap?redirect=/admin');
              }}
              className="flex h-11 w-full items-center justify-center rounded-full border border-[#DAD6CE] bg-white text-sm font-bold text-[#1C1F26] transition-colors hover:bg-[#F7F5F0]"
            >
              Đăng xuất & Đăng nhập bằng tài khoản Admin
            </button>
          </div>
        </div>
      </div>
    );
  }

  return <div className="contents">{children}</div>;
};
