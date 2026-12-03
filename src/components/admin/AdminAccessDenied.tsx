import Link from 'next/link';
import { AppIcon } from '@/components/icons';

/**
 * Màn báo lỗi quyền truy cập trong phần Admin (401 chưa đăng nhập, 403 không đủ quyền).
 *
 * @param props - Mã lỗi, thông điệp tuỳ chọn và đường dẫn đăng nhập lại.
 * @returns Thẻ báo lỗi quyền truy cập.
 */
export const AdminAccessDenied = (props: {
  status: 401 | 403;
  message?: string;
  redirectPath?: string;
}) => {
  const isUnauthorized = props.status === 401;
  const loginHref = `/dang-nhap?redirect=${props.redirectPath ?? '/admin'}`;

  return (
    <div className="flex min-h-[420px] w-full items-center justify-center">
      <div className="w-full max-w-md rounded-3xl border border-gm-outline bg-white p-6 text-center sm:p-8">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gm-primary-soft text-gm-primary-ink">
          <AppIcon name="lock" size={26} />
        </div>
        <h1 className="mt-4 text-xl font-bold text-gm-ink">
          {isUnauthorized ? 'Phiên đăng nhập không hợp lệ' : 'Bạn không có quyền truy cập'}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-gm-ink-muted">
          {props.message ??
            (isUnauthorized
              ? 'Vui lòng đăng nhập lại để tiếp tục.'
              : 'Trang này chỉ dành cho tài khoản Quản trị viên.')}
        </p>
        <Link
          href={isUnauthorized ? loginHref : '/admin'}
          className="mt-5 inline-flex h-10 items-center justify-center rounded-full bg-gm-primary px-5 text-sm font-bold text-white transition-colors hover:bg-gm-primary-ink"
        >
          {isUnauthorized ? 'Đăng nhập lại' : 'Về Bảng điều khiển'}
        </Link>
      </div>
    </div>
  );
};
