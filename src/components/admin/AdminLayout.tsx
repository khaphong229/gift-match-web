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
          <div className="flex items-center gap-3 border-b border-gm-outline bg-gm-surface px-4 py-3 lg:hidden">
            <button
              type="button"
              onClick={() => {
                setIsMobileSidebarOpen(true);
              }}
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-gm-ink transition-colors hover:bg-gm-surface-muted"
              aria-label="Mở menu quản trị"
            >
              <AppIcon name="menu" size={20} />
            </button>
            <div className="flex items-center gap-2">
              <GigiMark size={28} />
              <span className="text-sm font-black tracking-tight text-gm-ink">GiftMatch</span>
            </div>
          </div>

          {/* Dynamic Page Content */}
          <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">{props.children}</main>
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
