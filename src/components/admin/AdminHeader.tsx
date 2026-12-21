'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { AppIcon } from '@/components/icons';
import { fetchAdminNotificationLogs } from '@/features/admin/services/adminNotificationApi';
import type { AdminNotificationLogItem } from '@/features/admin/types/notificationLog';
import { LogoutConfirmDialog } from '@/features/auth/components/LogoutConfirmDialog';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { resolveAvatarUrl } from '@/utils/UserAvatar';

type AdminHeaderProps = {
  title?: string;
  subtitle?: string;
  onToggleSidebar?: () => void;
};

const ADMIN_ROUTE_TITLES: { prefix: string; title: string }[] = [
  { prefix: '/admin/matching', title: 'Gợi ý & AI Matching' },
  { prefix: '/admin/products', title: 'Quản lý sản phẩm & Quà' },
  { prefix: '/admin/tags-meanings', title: 'Quản lý Tag & Ý nghĩa món quà' },
  { prefix: '/admin/discovery', title: 'Quản lý bộ sưu tập Trang chủ' },
  { prefix: '/admin/affiliate-stats', title: 'Thống kê Affiliate & Sản phẩm nổi bật' },
  { prefix: '/admin/users', title: 'Quản lý người dùng' },
  { prefix: '/admin/notification-logs', title: 'Quản lý thông báo' },
  { prefix: '/admin/banks', title: 'Ngân hàng hỗ trợ' },
  { prefix: '/admin/subscription-plans', title: 'Quản lý gói dịch vụ (Free / Plus / Pro)' },
  { prefix: '/admin/payments', title: 'Đối soát thanh toán gói của người dùng' },
  { prefix: '/admin/withdrawal-settings', title: 'Quy đổi & Hạn mức rút' },
  { prefix: '/admin/coin-conversion-rules', title: 'Quy đổi & Hạn mức rút' },
  { prefix: '/admin/withdrawals', title: 'Duyệt rút tiền' },
  { prefix: '/admin/reward-videos', title: 'Quản lý Video nhận xu' },
  { prefix: '/admin/lucky-spin', title: 'Cấu hình Vòng quay may mắn' },
  { prefix: '/admin/vouchers', title: 'Kho Voucher đổi xu' },
  { prefix: '/admin/wallet/ledger', title: 'Ví xu & Sổ cái giao dịch' },
  { prefix: '/admin/wallets', title: 'Ví xu & Sổ cái giao dịch' },
  { prefix: '/admin/referrals', title: 'Theo dõi chương trình giới thiệu' },
  { prefix: '/admin/coin-settings', title: 'Cấu hình thưởng xu & mời bạn' },
  { prefix: '/admin', title: 'Bảng điều khiển' },
];

const resolveAdminHeaderTitle = (pathname: string | null): string => {
  if (!pathname) {
    return 'Bảng điều khiển';
  }
  const matched = ADMIN_ROUTE_TITLES.find((entry) =>
    entry.prefix === '/admin' ? pathname === '/admin' : pathname.startsWith(entry.prefix),
  );
  return matched?.title ?? 'Bảng điều khiển';
};

const formatAdminLogTime = (createdAt?: string): string => {
  if (!createdAt) {
    return '';
  }
  const diffMs = Date.now() - new Date(createdAt).getTime();
  if (Number.isNaN(diffMs)) {
    return createdAt;
  }
  const diffSec = Math.floor(diffMs / 1000);
  if (diffSec < 60) {
    return 'Vừa xong';
  }
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) {
    return `${diffMin} phút trước`;
  }
  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) {
    return `${diffHours} giờ trước`;
  }
  return new Date(createdAt).toLocaleDateString('vi-VN');
};

const getStatusBadge = (
  status: 'PENDING' | 'SENT' | 'SENT_WITH_FALLBACK' | 'FAILED' | 'MISSED',
) => {
  if (status === 'SENT') {
    return {
      label: 'Thành công',
      className: 'bg-gm-success-soft text-gm-success',
    };
  }
  if (status === 'SENT_WITH_FALLBACK') {
    return {
      label: 'Gửi dự phòng',
      className: 'bg-gm-coin-soft text-gm-coin-ink',
    };
  }
  if (status === 'FAILED') {
    return {
      label: 'Thất bại',
      className: 'bg-gm-error-soft text-gm-error',
    };
  }
  if (status === 'MISSED') {
    return {
      label: 'Đã quá giờ',
      className: 'bg-[#F3EFE6] text-[#7A5300]',
    };
  }
  return {
    label: 'Chờ gửi',
    className: 'bg-gm-surface-muted text-gm-ink-muted',
  };
};

const formatHeaderLogChannel = (channel: string): string => {
  if (channel === 'EMAIL') {
    return 'Email';
  }
  if (channel === 'WEB_PUSH') {
    return 'Web Push';
  }
  if (channel === 'IN_APP') {
    return 'Trong ứng dụng';
  }
  return channel;
};

const renderLogsContent = (isLoading: boolean, logs: AdminNotificationLogItem[] = []) => {
  const safeLogs = Array.isArray(logs) ? logs : [];
  if (isLoading) {
    return (
      <div className="py-5 text-center text-xs font-medium text-gm-ink-muted">
        Đang tải nhật ký...
      </div>
    );
  }
  if (safeLogs.length === 0) {
    return (
      <div className="py-5 text-center text-xs font-medium text-gm-ink-muted">
        Chưa có nhật ký gửi thông báo nào trong hệ thống.
      </div>
    );
  }
  return safeLogs.map((log) => {
    const statusInfo = getStatusBadge(log.sendStatus);
    const channelBadgeClass =
      log.channel === 'EMAIL'
        ? 'bg-gm-coin-soft text-gm-coin-ink'
        : 'bg-gm-primary-soft text-gm-primary-ink';

    return (
      <div
        key={log.id}
        className="flex flex-col gap-1 rounded-xl border border-gm-outline bg-gm-canvas p-3 text-left transition-colors hover:border-gm-primary/40 hover:bg-gm-surface"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${channelBadgeClass}`}>
              {formatHeaderLogChannel(log.channel)}
            </span>
            <span
              className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${statusInfo.className}`}
            >
              {statusInfo.label}
            </span>
          </div>
          <span className="text-[10px] font-medium text-gm-ink-muted">
            {formatAdminLogTime(log.createdAt)}
          </span>
        </div>

        <p className="mt-1 truncate text-xs font-bold text-gm-ink">{log.title}</p>
        <div className="flex items-center justify-between text-[11px] text-gm-ink-muted">
          <span className="truncate">
            Gửi tới: {log.targetEmail?.length ? log.targetEmail : 'Chưa cập nhật'}
          </span>
          {(log.retryCount ?? 0) > 0 && (
            <span className="font-semibold text-gm-coin-ink">(Thử lại: {log.retryCount})</span>
          )}
        </div>

        {log.lastError && (
          <p className="mt-0.5 line-clamp-1 text-[10px] font-medium text-gm-error">
            Lỗi: {log.lastError}
          </p>
        )}
      </div>
    );
  });
};

type AdminAccountPopoverProps = {
  adminName: string;
  adminInitials: string;
  adminRoleLabel: string;
  avatarUrl: string | null;
  onAvatarError: (url: string) => void;
  onRequestLogout: () => void;
};

const AdminAccountPopover = (props: AdminAccountPopoverProps) => {
  const [logs, setLogs] = useState<AdminNotificationLogItem[]>([]);
  const [hasLoadedLogs, setHasLoadedLogs] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isLoadingLogs, setIsLoadingLogs] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const failedCount = logs.filter(
    (item) => item.sendStatus === 'FAILED' || item.sendStatus === 'SENT_WITH_FALLBACK',
  ).length;

  useEffect(() => {
    let isCancelled = false;
    if (isDropdownOpen && !hasLoadedLogs) {
      const loadLogs = async () => {
        setIsLoadingLogs(true);
        try {
          const res = await fetchAdminNotificationLogs({ limit: 5 });
          if (!isCancelled) {
            setLogs(Array.isArray(res?.items) ? res.items : []);
            setHasLoadedLogs(true);
          }
        } catch {
          if (!isCancelled) {
            setLogs([]);
            setHasLoadedLogs(true);
          }
        } finally {
          if (!isCancelled) {
            setIsLoadingLogs(false);
          }
        }
      };
      void loadLogs();
    }
    return () => {
      isCancelled = true;
    };
  }, [hasLoadedLogs, isDropdownOpen]);

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (
        dropdownRef.current &&
        event.target instanceof Node &&
        !dropdownRef.current.contains(event.target)
      ) {
        setIsDropdownOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsDropdownOpen(false);
      }
    };
    if (isDropdownOpen) {
      document.addEventListener('pointerdown', handlePointerDown);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isDropdownOpen]);

  return (
    <div ref={dropdownRef} className="relative">
      <button
        type="button"
        onClick={() => {
          setIsDropdownOpen((prev) => !prev);
        }}
        aria-expanded={isDropdownOpen}
        aria-haspopup="dialog"
        aria-label={`Tài khoản quản trị (${props.adminName})`}
        title={`${props.adminName} · ${props.adminRoleLabel}`}
        className="relative flex size-[38px] cursor-pointer items-center justify-center overflow-hidden rounded-full border border-gm-primary bg-gm-primary-soft text-xs leading-[18px] font-semibold text-gm-primary-ink transition-colors hover:bg-gm-primary hover:text-gm-surface"
      >
        {props.avatarUrl ? (
          // oxlint-disable-next-line nextjs/no-img-element
          <img
            src={props.avatarUrl}
            alt={props.adminName}
            width={38}
            height={38}
            referrerPolicy="no-referrer"
            onError={() => {
              if (props.avatarUrl) {
                props.onAvatarError(props.avatarUrl);
              }
            }}
            className="size-full object-cover"
          />
        ) : (
          <span>{props.adminInitials}</span>
        )}
        {failedCount > 0 && (
          <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-gm-error px-1 text-[10px] font-bold text-gm-surface">
            {failedCount}
          </span>
        )}
      </button>

      {isDropdownOpen && (
        <div className="absolute right-0 z-50 mt-2 w-[calc(100vw-2rem)] max-w-96 rounded-gm-card border border-gm-outline bg-gm-surface p-4 shadow-gm-card-hover">
          <div className="flex items-center justify-between gap-3 border-b border-gm-outline pb-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-gm-ink">{props.adminName}</p>
              <p className="truncate text-xs text-gm-ink-muted">{props.adminRoleLabel}</p>
            </div>
            <span className="shrink-0 rounded-full border border-gm-primary bg-gm-primary-soft px-2.5 py-0.5 text-[11px] font-semibold text-gm-primary-ink">
              {props.adminInitials}
            </span>
          </div>

          <div className="mt-3 flex items-center justify-between">
            <span className="text-xs font-bold text-gm-ink">Nhật ký thông báo</span>
            <Link
              href="/admin/notification-logs"
              onClick={() => {
                setIsDropdownOpen(false);
              }}
              className="text-xs font-semibold text-gm-primary-ink hover:underline"
            >
              Xem tất cả
            </Link>
          </div>

          <div className="mt-2.5 flex max-h-72 flex-col gap-2 overflow-y-auto pr-1">
            {renderLogsContent(isLoadingLogs, logs)}
          </div>

          <div className="mt-3 border-t border-gm-outline pt-3">
            <button
              type="button"
              onClick={() => {
                setIsDropdownOpen(false);
                props.onRequestLogout();
              }}
              className="flex w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-gm-outline bg-gm-canvas px-3 py-2 text-xs font-bold text-gm-error transition-colors hover:border-gm-error/30 hover:bg-gm-error-soft"
            >
              <AppIcon name="logout" size={16} />
              <span>Đăng xuất</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

const resolveAdminProfile = (
  user: ReturnType<typeof useAuth>['user'],
  failedAvatarUrl: string | null,
) => {
  const adminName = user?.name ?? 'Admin Master';
  const adminInitials = (user?.initials ?? 'AD').toUpperCase().slice(0, 3);
  const adminRoleLabel =
    typeof user?.role === 'object' ? user.role.name : (user?.role ?? 'Quản trị viên');
  const resolvedAvatarUrl = resolveAvatarUrl(user);
  const avatarUrl = resolvedAvatarUrl === failedAvatarUrl ? null : resolvedAvatarUrl;
  return { adminName, adminInitials, adminRoleLabel, avatarUrl };
};

/**
 * Shared top header bar for Admin portal matching Figma `03 — Admin` screens.
 *
 * @param props - Component properties including title, subtitle, and sidebar toggle.
 * @returns Responsive admin header element sitting directly on the warm cream canvas.
 */
export const AdminHeader = (props: AdminHeaderProps) => {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [isLogoutConfirmOpen, setIsLogoutConfirmOpen] = useState(false);
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string | null>(null);

  const { adminName, adminInitials, adminRoleLabel, avatarUrl } = resolveAdminProfile(
    user,
    failedAvatarUrl,
  );

  const resolvedTitle = props.title ?? resolveAdminHeaderTitle(pathname);
  const resolvedSubtitle = props.subtitle;

  const handleLogout = () => {
    setIsLogoutConfirmOpen(false);
    logout();
    router.push('/dang-nhap?redirect=/admin');
  };

  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-4 bg-gm-canvas px-4 pt-5 pb-2 sm:px-6 lg:px-8 lg:pt-7 lg:pb-2">
        <div className="flex min-w-0 items-center gap-3">
          {props.onToggleSidebar && (
            <button
              type="button"
              onClick={props.onToggleSidebar}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-gm-ink transition-colors hover:bg-gm-surface-muted lg:hidden"
              aria-label="Mở menu quản trị"
            >
              <AppIcon name="menu" size={20} />
            </button>
          )}

          <div className="min-w-0">
            <h1 className="truncate text-2xl leading-9 font-extrabold tracking-tight text-gm-ink sm:text-[28px]">
              {resolvedTitle}
            </h1>
            {resolvedSubtitle && (
              <p className="mt-0.5 truncate text-xs text-gm-ink-muted sm:text-sm">
                {resolvedSubtitle}
              </p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-3">
          <AdminAccountPopover
            adminName={adminName}
            adminInitials={adminInitials}
            adminRoleLabel={adminRoleLabel}
            avatarUrl={avatarUrl}
            onAvatarError={setFailedAvatarUrl}
            onRequestLogout={() => {
              setIsLogoutConfirmOpen(true);
            }}
          />
        </div>
      </header>

      <LogoutConfirmDialog
        isOpen={isLogoutConfirmOpen}
        title="Đăng xuất khỏi trang quản trị?"
        description="Phiên làm việc quản trị hiện tại sẽ kết thúc. Bạn cần đăng nhập lại để tiếp tục thao tác."
        onConfirm={handleLogout}
        onCancel={() => {
          setIsLogoutConfirmOpen(false);
        }}
      />
    </>
  );
};
