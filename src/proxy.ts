/**
 * Next.js Edge Middleware / Proxy Route Guard.
 *
 * Kiểm soát quyền truy cập route:
 * - Khi chưa đăng nhập: Chỉ được vào Landing page (/) và trang xác thực (/dang-nhap, /dang-ky).
 *   Mọi truy cập vào các route được bảo vệ (/trang-chu, /nguoi-nhan, /lich, ...) sẽ bị chuyển hướng về /dang-nhap.
 * - Sau khi đăng nhập: Route mặc định là /trang-chu.
 *   Nếu vào lại landing page (/) hoặc trang auth (/dang-nhap, /dang-ky), tự động đưa về /trang-chu.
 */

import type { NextFetchEvent, NextRequest } from 'next/server';
import { NextResponse } from 'next/server';

/**
 * Chuẩn hóa pathname bằng cách loại bỏ locale prefix nếu có (ví dụ: /vi, /en, /fr).
 *
 * @param pathname - Đường dẫn URL ban đầu.
 * @returns Đường dẫn đã chuẩn hóa.
 */
const normalizePathname = (pathname: string): string => {
  const stripped = pathname.replace(/^\/(vi|en|fr)(?=\/|$)/u, '');
  return stripped === '' ? '/' : stripped;
};

/**
 * Kiểm tra xem pathname có phải là trang xác thực hay không.
 *
 * @param pathname - Đường dẫn URL.
 * @returns True nếu là route đăng nhập hoặc đăng ký.
 */
const isAuthRoute = (pathname: string): boolean => {
  const path = normalizePathname(pathname);
  return (
    path === '/dang-nhap' ||
    path.startsWith('/dang-nhap/') ||
    path === '/quen-mat-khau' ||
    path.startsWith('/quen-mat-khau/') ||
    path === '/sign-in' ||
    path.startsWith('/sign-in/') ||
    path === '/login' ||
    path.startsWith('/login/') ||
    path === '/dang-ky' ||
    path.startsWith('/dang-ky/') ||
    path === '/dang-ki' ||
    path.startsWith('/dang-ki/') ||
    path === '/sign-up' ||
    path.startsWith('/sign-up/')
  );
};

/**
 * Kiểm tra xem pathname có phải là trang Landing Page (công khai) hay không.
 *
 * @param pathname - Đường dẫn URL.
 * @returns True nếu là trang landing page.
 */
const isLandingRoute = (pathname: string): boolean => {
  const path = normalizePathname(pathname);
  return path === '/';
};

/**
 * Kiểm tra xem pathname có phải là trang đặt lại mật khẩu hay không.
 *
 * @param pathname - Đường dẫn URL.
 * @returns True nếu là route đặt lại mật khẩu.
 */
const isPasswordChangeRoute = (pathname: string): boolean => {
  const path = normalizePathname(pathname);
  return path === '/password-change' || path.startsWith('/password-change/');
};

/**
 * Middleware xử lý điều hướng và bảo vệ route.
 *
 * @param request - NextRequest từ client.
 * @param _event - NextFetchEvent runtime.
 * @returns Phản hồi chuyển hướng hoặc cho phép tiếp tục.
 */
export default function proxy(request: NextRequest, _event?: NextFetchEvent) {
  const { pathname } = request.nextUrl;

  // Cho phép truy cập trang đặt lại mật khẩu (/password-change) công khai
  if (isPasswordChangeRoute(pathname)) {
    return NextResponse.next();
  }

  // Lấy token xác thực từ cookie (JWT token của API Gateway)
  const token = request.cookies.get('auth_token')?.value ?? request.cookies.get('token')?.value;

  const isAuthenticated = Boolean(token && token.trim().length > 0);

  // 1. Người dùng ĐÃ ĐĂNG NHẬP
  if (isAuthenticated) {
    // Nếu truy cập Landing Page (/) hoặc Auth (/dang-nhap, /dang-ky),
    // tự động chuyển hướng về trang chủ người dùng (/trang-chu)
    if (isLandingRoute(pathname) || isAuthRoute(pathname)) {
      const homeUrl = new URL('/trang-chu', request.url);
      return NextResponse.redirect(homeUrl);
    }

    return NextResponse.next();
  }

  // 2. Người dùng CHƯA ĐĂNG NHẬP
  // Chỉ cho phép xem Landing Page (/) hoặc các trang Auth (/dang-nhap, /dang-ky)
  if (isLandingRoute(pathname) || isAuthRoute(pathname)) {
    return NextResponse.next();
  }

  // Mọi route được bảo vệ khác chuyển hướng về /dang-nhap
  const signInUrl = new URL('/dang-nhap', request.url);
  return NextResponse.redirect(signInUrl);
}

export const config = {
  // Match all pathnames except for
  // - … if they start with `/_next`, `/_vercel` or `monitoring`
  // - … the ones containing a dot (e.g. `favicon.ico`)
  matcher: '/((?!_next|_vercel|monitoring|api|.*\\..*).*)',
};
