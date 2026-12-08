import type { ReactNode } from 'react';

/**
 * Chuẩn chiều rộng và lề ngang dùng chung giữa `UserHeader`, vùng nội dung chính và `UserFooter`.
 * Khớp chuẩn 1280px nội dung bên trong khung 1344px + `lg:px-8` để hai mép thẳng tuyệt đối.
 */
export const USER_SHELL_WIDTH_CLASS = 'mx-auto w-full max-w-[1344px] px-4 sm:px-6 lg:px-8';

/**
 * Khung bọc nội dung chuẩn cho toàn bộ màn hình người dùng sau đăng nhập.
 *
 * @param props - Nội dung trang và class bổ sung nếu cần điều chỉnh khoảng cách dọc.
 * @returns Container gióng thẳng hai mép với thanh điều hướng `UserHeader`.
 */
export const UserPageContainer = (props: { children: ReactNode; className?: string }) => (
  <div
    data-slot="user-page-container"
    className={`${USER_SHELL_WIDTH_CLASS} flex min-w-0 flex-col gap-6 pt-6 sm:pt-7 lg:gap-7 lg:pt-8 ${props.className ?? ''}`}
  >
    {props.children}
  </div>
);
