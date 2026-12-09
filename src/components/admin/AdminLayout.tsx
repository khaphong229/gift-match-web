'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { AppIcon, GigiMark } from '@/components/icons';
import { LogoutConfirmDialog } from '@/features/auth/components/LogoutConfirmDialog';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { resolveAvatarUrl } from '@/utils/UserAvatar';
import { AdminGuard } from './AdminGuard';
import { AdminSidebar } from './AdminSidebar';

type AdminLayoutProps = {
  children: React.ReactNode;
  skipAuthCheck?: boolean;
};

/**
 * Reusable full layout component for the Admin portal with responsive sidebar and mobile drawer trigger.
 *
 * @param props - Layout properties wrapping child page content.
 * @returns Master Admin layout structure.
 */
export const AdminLayout = (props: AdminLayoutProps) => {
  const router = useRouter();
  const { user, logout } = useAuth();
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isDesktopSidebarCollapsed, setIsDesktopSidebarCollapsed] = useState(false);
  const [isLogoutConfirmOpen, setIsLogoutConfirmOpen] = useState(false);

  const adminName = user?.name ?? 'Admin Master';
  const adminInitials = (user?.initials ?? 'AD').toUpperCase().slice(0, 3);
  const adminRoleLabel =
    typeof user?.role === 'object' ? user.role.name : (user?.role ?? 'Quản trị viên');

  const handleLogout = () => {
    setIsLogoutConfirmOpen(false);
    logout();
    router.push('/dang-nhap?redirect=/admin');
  };

  return (
    <AdminGuard skipAuthCheck={props.skipAuthCheck}>
      <div className="flex min-h-screen bg-gm-canvas font-sans text-gm-ink antialiased">
        {/* 1. Sidebar Navigation (Desktop icon-rail collapsible + Mobile Drawer) */}
        <AdminSidebar
          isOpen={isMobileSidebarOpen}
          isCollapsed={isDesktopSidebarCollapsed}
          onToggleCollapse={() => {
            setIsDesktopSidebarCollapsed((prev) => !prev);
          }}
          onClose={() => {
            setIsMobileSidebarOpen(false);
          }}
          onLogout={() => {
            setIsMobileSidebarOpen(false);
            setIsLogoutConfirmOpen(true);
          }}
          adminName={adminName}
          adminInitials={adminInitials}
          adminRoleLabel={adminRoleLabel}
          adminAvatarUrl={resolveAvatarUrl(user)}
        />

        {/* 2. Main Content Column */}
        <div className="flex min-w-0 flex-1 flex-col">
          {/* Mobile-only navigation bar */}
          <div className="sticky top-0 z-30 flex items-center justify-between gap-3 border-b border-gm-outline bg-gm-surface/95 px-4 py-2.5 backdrop-blur-md lg:hidden">
            <div className="flex min-w-0 items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setIsMobileSidebarOpen(true);
                }}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-gm-ink transition-colors hover:bg-gm-surface-muted"
                aria-label="Mở menu quản trị"
              >
                <AppIcon name="menu" size={20} />
              </button>
              <div className="flex min-w-0 items-center gap-2">
                <GigiMark size={28} />
                <span className="truncate text-sm font-black tracking-tight text-gm-ink">
                  GiftMatch
                </span>
                <span className="shrink-0 rounded-full bg-gm-primary-soft px-2 py-0.5 text-[11px] font-extrabold text-gm-primary-ink">
                  Admin
                </span>
              </div>
            </div>
          </div>

          {/* Dynamic Page Content */}
          <main className="min-w-0 flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">{props.children}</main>
        </div>
      </div>

      <LogoutConfirmDialog
        isOpen={isLogoutConfirmOpen}
        title="Đăng xuất khỏi trang quản trị?"
        description="Phiên làm việc quản trị hiện tại sẽ kết thúc. Bạn cần đăng nhập lại để tiếp tục thao tác."
        onConfirm={handleLogout}
        onCancel={() => {
          setIsLogoutConfirmOpen(false);
        }}
      />
    </AdminGuard>
  );
};
