'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { BellIcon } from '@/components/icons';
import { InitialsAvatar } from '@/components/ui';
import { fetchAdminNotificationLogs } from '@/features/admin/services/adminNotificationApi';
import type { AdminNotificationLogItem } from '@/features/admin/types/notificationLog';
import { LogoutConfirmDialog } from '@/features/auth/components/LogoutConfirmDialog';
import { useAuth } from '@/features/auth/hooks/useAuth';

type AdminHeaderProps = {
  title?: string;
  subtitle?: string;
  onToggleSidebar?: () => void;
};

const ADMIN_ROUTE_TITLES: { prefix: string; title: string }[] = [
  { prefix: '/admin/matching', title: 'Gợi ý & AI Matching' },
  { prefix: '/admin/products', title: 'Quản lý sản phẩm & Quà' },
  { prefix: '/admin/tags-meanings', title: 'Quản lý Tag & Ý nghĩa món quà' },
  { prefix: '/admin/discovery', title: 'Quản lý Feed Trang chủ (Discovery)' },
  { prefix: '/admin/affiliate-stats', title: 'Thống kê Affiliate & Top Trending' },
  { prefix: '/admin/notification-logs', title: 'Nhật ký thông báo' },
  { prefix: '/admin/banks', title: 'Ngân hàng hỗ trợ' },
  { prefix: '/admin/subscription-plans', title: 'Gói đăng ký' },
  { prefix: '/admin/payments', title: 'Giao dịch gói cước' },
  { prefix: '/admin/withdrawal-settings', title: 'Quy đổi & Hạn mức rút' },
  { prefix: '/admin/coin-conversion-rules', title: 'Quy đổi & Hạn mức rút' },
  { prefix: '/admin/withdrawals', title: 'Duyệt rút tiền' },
  { prefix: '/admin/reward-videos', title: 'Video nhận xu' },
  { prefix: '/admin/lucky-spin', title: 'Vòng quay may mắn' },
  { prefix: '/admin/vouchers', title: 'Kho voucher' },
  { prefix: '/admin/wallet/ledger', title: 'Ví xu & Sổ cái' },
  { prefix: '/admin/wallets', title: 'Ví xu & Sổ cái' },
  { prefix: '/admin/referrals', title: 'Theo dõi giới thiệu' },
  { prefix: '/admin/coin-settings', title: 'Cấu hình thưởng mời bạn' },
  { prefix: '/admin', title: 'Bảng điều khiển Quản trị' },
];

const resolveAdminHeaderTitle = (pathname: string | null): string => {
  if (!pathname) {
    return 'Bảng điều khiển Quản trị';
  }
  const matched = ADMIN_ROUTE_TITLES.find((entry) =>
    entry.prefix === '/admin' ? pathname === '/admin' : pathname.startsWith(entry.prefix),
  );
  return matched?.title ?? 'Bảng điều khiển Quản trị';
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

const getStatusBadge = (status: 'PENDING' | 'SENT' | 'SENT_WITH_FALLBACK' | 'FAILED') => {
  if (status === 'SENT') {
    return {
      label: 'Thành công',
      className: 'bg-[#ECFDF5] text-[#15803D]',
    };
  }
  if (status === 'SENT_WITH_FALLBACK') {
    return {
      label: 'Gửi dự phòng',
      className: 'bg-[#FDF3D8] text-[#7A5300]',
    };
  }
  if (status === 'FAILED') {
    return {
      label: 'Thất bại',
      className: 'bg-[#FEF2F2] text-[#C83E3B]',
    };
  }
  return {
    label: 'Chờ gửi',
    className: 'bg-[#F3EFE6] text-[#7D828A]',
  };
};

const renderLogsContent = (isLoading: boolean, logs: AdminNotificationLogItem[] = []) => {
  const safeLogs = Array.isArray(logs) ? logs : [];
  if (isLoading) {
    return (
      <div className="py-6 text-center text-xs font-medium text-[#7D828A]">Đang tải nhật ký...</div>
    );
  }
  if (safeLogs.length === 0) {
    return (
      <div className="py-6 text-center text-xs font-medium text-[#7D828A]">
        Chưa có nhật ký gửi thông báo nào trong hệ thống.
      </div>
    );
  }
  return safeLogs.map((log) => {
    const statusInfo = getStatusBadge(log.sendStatus);
    const channelBadgeClass =
      log.channel === 'EMAIL' ? 'bg-[#FDF3D8] text-[#7A5300]' : 'bg-[#FDE8E1] text-[#D95D4C]';

    return (
      <div
        key={log.id}
        className="flex flex-col gap-1 rounded-xl border border-[#ECE6DA] bg-[#FCF9F2] p-3 text-left transition-colors hover:border-[#D95D4C]/40 hover:bg-white"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <span
              className={`rounded-md px-1.5 py-0.5 text-[10px] font-extrabold ${channelBadgeClass}`}
            >
              {log.channel}
            </span>
            <span
              className={`rounded-md px-1.5 py-0.5 text-[10px] font-extrabold ${statusInfo.className}`}
            >
              {statusInfo.label}
            </span>
          </div>
          <span className="text-[10px] font-medium text-[#7D828A]">
            {formatAdminLogTime(log.createdAt)}
          </span>
        </div>

        <p className="mt-1 truncate text-xs font-bold text-[#23272D]">{log.title}</p>
        <div className="flex items-center justify-between text-[11px] text-[#7D828A]">
          <span className="truncate">
            Gửi tới: {log.targetEmail?.length ? log.targetEmail : 'N/A'}
          </span>
          {(log.retryCount ?? 0) > 0 && (
            <span className="font-semibold text-[#7A5300]">(Thử lại: {log.retryCount})</span>
          )}
        </div>

        {log.lastError && (
          <p className="mt-0.5 line-clamp-1 text-[10px] font-medium text-[#C83E3B]">
            Lỗi: {log.lastError}
          </p>
        )}
      </div>
    );
  });
};

/**
 * Shared top header bar for Admin portal.
 *
 * @param props - Component properties including title and sidebar toggle handler.
 * @returns Responsive admin header element.
 */
export const AdminHeader = (props: AdminHeaderProps) => {
  const pathname = usePathname();
  const router = useRouter();
  const { user, logout } = useAuth();
  const [logs, setLogs] = useState<AdminNotificationLogItem[]>([]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isLoadingLogs, setIsLoadingLogs] = useState(false);
  const [isLogoutConfirmOpen, setIsLogoutConfirmOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const adminName = user?.name ?? 'Admin Master';
  const adminInitials = user?.initials ?? 'AD';
  const adminRoleLabel =
    typeof user?.role === 'object' ? user.role.name : (user?.role ?? 'Quản trị viên cấp cao');

  const failedCount = (Array.isArray(logs) ? logs : []).filter(
    (item) => item.sendStatus === 'FAILED' || item.sendStatus === 'SENT_WITH_FALLBACK',
  ).length;

  useEffect(() => {
    let isCancelled = false;
    const loadLogs = async () => {
      setIsLoadingLogs(true);
      try {
        const res = await fetchAdminNotificationLogs({ limit: 5 });
        if (!isCancelled) {
          setLogs(Array.isArray(res?.items) ? res.items : []);
        }
      } catch {
        if (!isCancelled) {
          setLogs([]);
        }
      } finally {
        if (!isCancelled) {
          setIsLoadingLogs(false);
        }
      }
    };
    void loadLogs();
    return () => {
      isCancelled = true;
    };
  }, []);

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (
        isDropdownOpen &&
        dropdownRef.current &&
        event.target instanceof Node &&
        !dropdownRef.current.contains(event.target)
      ) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [isDropdownOpen]);

  const handleLogout = () => {
    setIsLogoutConfirmOpen(false);
    logout();
    router.push('/dang-nhap?redirect=/admin');
  };

  return (
    <>
      <header className="sticky top-0 z-30 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-[#E2DED6] bg-white/95 px-4 backdrop-blur-md sm:px-6 lg:px-8">
        <div className="flex min-w-0 items-center gap-3">
          {props.onToggleSidebar && (
            <button
              type="button"
              onClick={props.onToggleSidebar}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[#1C1F26] hover:bg-[#F7F5F0] lg:hidden"
              aria-label="Mở menu quản trị"
            >
              <svg
                className="h-5 w-5"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth="2"
                stroke="currentColor"
                aria-hidden="true"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5"
                />
              </svg>
            </button>
          )}

          <div className="min-w-0">
            <h1 className="truncate text-base font-extrabold text-[#1C1F26] sm:text-lg">
              {props.title ?? resolveAdminHeaderTitle(pathname)}
            </h1>
            {props.subtitle && (
              <p className="hidden truncate text-xs text-[#7C8293] sm:block">{props.subtitle}</p>
            )}
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <div ref={dropdownRef} className="relative">
            <button
              type="button"
              onClick={() => {
                setIsDropdownOpen(!isDropdownOpen);
              }}
              className="relative flex h-9 w-9 items-center justify-center rounded-lg text-[#5B6170] transition-colors hover:bg-[#F7F5F0] hover:text-[#1C1F26]"
              aria-label="Nhật ký thông báo hệ thống"
              title="Nhật ký thông báo hệ thống"
            >
              <BellIcon size={18} />
              {failedCount > 0 && (
                <span className="absolute top-0.5 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[#E5484D] px-1 text-[10px] font-bold text-white">
                  {failedCount}
                </span>
              )}
            </button>

            {isDropdownOpen && (
              <div className="absolute right-0 z-50 mt-2 w-[calc(100vw-2rem)] max-w-96 rounded-2xl border border-[#E2DED6] bg-white p-4 shadow-xl">
                <div className="flex items-center justify-between border-b border-[#E2DED6] pb-3">
                  <span className="text-sm font-bold text-[#1C1F26]">Nhật ký thông báo</span>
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

                <div className="mt-3 flex max-h-80 flex-col gap-2 overflow-y-auto pr-1">
                  {renderLogsContent(isLoadingLogs, logs)}
                </div>
              </div>
            )}
          </div>

          <div className="mx-1 h-6 w-px bg-[#E2DED6]" />

          <div className="flex items-center gap-2.5">
            <InitialsAvatar initials={adminInitials} imageUrl={user?.avatarUrl} alt={adminName} />
            <div className="hidden flex-col leading-tight md:flex">
              <span className="text-sm font-bold text-[#1C1F26]">{adminName}</span>
              <span className="text-[11px] text-[#7C8293]">{adminRoleLabel}</span>
            </div>
            <button
              type="button"
              onClick={() => {
                setIsLogoutConfirmOpen(true);
              }}
              title="Đăng xuất"
              aria-label="Đăng xuất"
              className="flex h-9 w-9 items-center justify-center rounded-lg text-[#7C8293] transition-colors hover:bg-[#FEECEC] hover:text-[#E5484D]"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
                <polyline points="16 17 21 12 16 7" />
                <line x1="21" y1="12" x2="9" y2="12" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      <LogoutConfirmDialog
        isOpen={isLogoutConfirmOpen}
        description="Bạn có chắc muốn đăng xuất khỏi trang quản trị?"
        onConfirm={handleLogout}
        onCancel={() => {
          setIsLogoutConfirmOpen(false);
        }}
      />
    </>
  );
};
