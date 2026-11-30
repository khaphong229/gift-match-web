'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { BellIcon, SearchIcon, SparkleIcon } from '@/components/icons';
import { fetchAdminNotificationLogs } from '@/features/admin/services/adminNotificationApi';
import type { AdminNotificationLogItem } from '@/features/admin/types/notificationLog';
import { useAuth } from '@/features/auth/hooks/useAuth';

type AdminHeaderProps = {
  title?: string;
  subtitle?: string;
  onToggleSidebar?: () => void;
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
      className: 'bg-[#E2F1EE] text-[#0E7C6B]',
    };
  }
  if (status === 'SENT_WITH_FALLBACK') {
    return {
      label: 'Fallback',
      className: 'bg-[#FBF0D9] text-[#A46700]',
    };
  }
  if (status === 'FAILED') {
    return {
      label: 'Thất bại',
      className: 'bg-[#FEECEC] text-[#E5484D]',
    };
  }
  return {
    label: 'Chờ gửi',
    className: 'bg-[#F0EDE7] text-[#5B6170]',
  };
};

const renderLogsContent = (isLoading: boolean, logs: AdminNotificationLogItem[] = []) => {
  const safeLogs = Array.isArray(logs) ? logs : [];
  if (isLoading) {
    return (
      <div className="py-6 text-center text-xs font-medium text-[#7C8293]">Đang tải nhật ký...</div>
    );
  }
  if (safeLogs.length === 0) {
    return (
      <div className="py-6 text-center text-xs font-medium text-[#7C8293]">
        Chưa có nhật ký gửi thông báo nào trong hệ thống.
      </div>
    );
  }
  return safeLogs.map((log) => {
    const statusInfo = getStatusBadge(log.sendStatus);
    const channelBadgeClass =
      log.channel === 'EMAIL' ? 'bg-[#EBF2FE] text-[#1D63ED]' : 'bg-[#E2F1EE] text-[#0E7C6B]';

    return (
      <div
        key={log.id}
        className="flex flex-col gap-1 rounded-xl border border-[#EFECE6] bg-[#FAF9F5] p-3 text-left transition-colors hover:border-[#DAD6CE] hover:bg-white"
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
          <span className="text-[10px] font-medium text-[#7C8293]">
            {formatAdminLogTime(log.createdAt)}
          </span>
        </div>

        <p className="mt-1 truncate text-xs font-bold text-[#1C1F26]">{log.title}</p>
        <div className="flex items-center justify-between text-[11px] text-[#5B6170]">
          <span className="truncate">
            Gửi tới: {log.targetEmail?.length ? log.targetEmail : 'N/A'}
          </span>
          {(log.retryCount ?? 0) > 0 && (
            <span className="font-semibold text-[#A46700]">(Thử lại: {log.retryCount})</span>
          )}
        </div>

        {log.lastError && (
          <p className="mt-0.5 line-clamp-1 text-[10px] font-medium text-[#E5484D]">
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
  const router = useRouter();
  const { user, logout } = useAuth();
  const [logs, setLogs] = useState<AdminNotificationLogItem[]>([]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isLoadingLogs, setIsLoadingLogs] = useState(false);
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
    logout();
    router.push('/dang-nhap?redirect=/admin');
  };

  return (
    <header className="sticky top-0 z-30 flex h-18 shrink-0 items-center justify-between border-b border-[#DAD6CE] bg-white/95 px-4 backdrop-blur-md sm:px-6 lg:px-8">
      {/* Left side: Hamburger button & Page Title */}
      <div className="flex items-center gap-3 sm:gap-4">
        {props.onToggleSidebar && (
          <button
            type="button"
            onClick={props.onToggleSidebar}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#DAD6CE] text-[#1C1F26] hover:bg-[#F7F5F0] lg:hidden"
            aria-label="Mở menu quản trị"
          >
            {/* Hamburger SVG */}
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

        <div>
          <div className="flex items-center gap-2">
            <span className="hidden text-xs font-bold tracking-wider text-[#7C8293] uppercase sm:inline-block">
              Hệ thống GiftMatch
            </span>
            <span className="hidden text-xs text-[#DAD6CE] sm:inline-block">•</span>
            <h1 className="text-base font-extrabold text-[#1C1F26] sm:text-lg">
              {props.title ?? 'Bảng điều khiển Quản trị'}
            </h1>
          </div>
          {props.subtitle && <p className="text-xs font-medium text-[#5B6170]">{props.subtitle}</p>}
        </div>
      </div>

      {/* Center: Global Quick Search (desktop) */}
      <div className="hidden max-w-md flex-1 px-6 md:block">
        <div className="relative">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-[#7C8293]">
            <SearchIcon size={16} />
          </div>
          <input
            type="text"
            readOnly
            placeholder="Tìm kiếm nhanh dữ liệu, sản phẩm, người dùng... (Ctrl + K)"
            className="h-10 w-full rounded-full border border-[#DAD6CE] bg-[#F7F5F0] pr-12 pl-9 text-xs font-medium text-[#1C1F26] placeholder-[#7C8293] transition-all hover:border-[#0E7C6B]/40 focus:border-[#0E7C6B] focus:bg-white focus:outline-hidden"
          />
          <kbd className="pointer-events-none absolute inset-y-0 right-2 my-auto flex h-6 items-center rounded border border-[#DAD6CE] bg-white px-2 text-[10px] font-bold text-[#7C8293]">
            ⌘K
          </kbd>
        </div>
      </div>

      {/* Right side: Quick Links, Notification Bell & Admin Profile */}
      <div className="flex items-center gap-2.5 sm:gap-4">
        {/* View Client Site Button */}
        <Link
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          className="hidden items-center gap-1.5 rounded-full border border-[#DAD6CE] bg-white px-3 py-1.5 text-xs font-bold text-[#1C1F26] transition-colors hover:border-[#0E7C6B] hover:text-[#0E7C6B] sm:inline-flex"
        >
          <SparkleIcon size={14} />
          <span>Xem Website</span>
        </Link>

        {/* Notifications Button & Dropdown */}
        <div ref={dropdownRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setIsDropdownOpen(!isDropdownOpen);
            }}
            className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[#DAD6CE] bg-white text-[#1C1F26] transition-colors hover:bg-[#F7F5F0]"
            aria-label="Nhật ký thông báo hệ thống"
            title="Nhật ký thông báo hệ thống"
          >
            <BellIcon size={18} />
            {failedCount > 0 ? (
              <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#E5484D] px-1 text-[10px] font-black text-white ring-2 ring-white">
                {failedCount}
              </span>
            ) : (
              <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-[#0E7C6B] ring-2 ring-white" />
            )}
          </button>

          {isDropdownOpen && (
            <div className="absolute right-0 z-50 mt-3 w-88 rounded-2xl border border-[#DAD6CE] bg-white p-4 shadow-2xl sm:w-96">
              <div className="flex items-center justify-between border-b border-[#E2DED6] pb-3">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-black text-[#1C1F26]">
                    Nhật ký thông báo hệ thống
                  </span>
                  <span className="rounded-full bg-[#E2F1EE] px-2 py-0.5 text-[10px] font-extrabold text-[#0E7C6B]">
                    Admin
                  </span>
                </div>

                <Link
                  href="/admin/notification-logs"
                  onClick={() => {
                    setIsDropdownOpen(false);
                  }}
                  className="text-xs font-bold text-[#0E7C6B] hover:underline"
                >
                  Xem tất cả
                </Link>
              </div>

              <div className="mt-3 flex max-h-80 flex-col gap-2 overflow-y-auto pr-1">
                {renderLogsContent(isLoadingLogs, logs)}
              </div>

              <div className="mt-3 border-t border-[#E2DED6] pt-2.5 text-center">
                <Link
                  href="/admin/notification-logs"
                  onClick={() => {
                    setIsDropdownOpen(false);
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0E7C6B] hover:underline"
                >
                  <span>Mở Quản lý Nhật ký & Gửi lại (Re-send)</span>
                  <svg
                    width="12"
                    height="12"
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                  >
                    <polyline points="9 18 15 12 9 6" />
                  </svg>
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Divider */}
        <div className="h-6 w-px bg-[#DAD6CE]" />

        {/* Admin User Profile */}
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#0E7C6B] to-[#0A5F52] text-xs font-black tracking-wider text-white shadow-sm">
            {adminInitials}
          </div>

          <div className="hidden flex-col text-left xl:flex">
            <span className="text-xs font-extrabold text-[#1C1F26]">{adminName}</span>
            <span className="text-[10px] font-bold text-[#0E7C6B]">{adminRoleLabel}</span>
          </div>

          {/* Quick Admin Logout button */}
          <button
            type="button"
            onClick={handleLogout}
            title="Đăng xuất tài khoản Quản trị"
            className="ml-2 hidden items-center gap-1 rounded-full border border-[#DAD6CE] bg-white px-2.5 py-1 text-[11px] font-bold text-[#E5484D] shadow-2xs transition-colors hover:border-[#E5484D]/40 hover:bg-[#FEECEC] sm:inline-flex"
          >
            <svg
              width="13"
              height="13"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.4"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" />
              <polyline points="16 17 21 12 16 7" />
              <line x1="21" y1="12" x2="9" y2="12" />
            </svg>
            <span>Thoát</span>
          </button>
        </div>
      </div>
    </header>
  );
};
