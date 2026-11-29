'use client';

import { useState } from 'react';
import { GlobalToastListener } from '@/components/ui/GlobalToastListener';
import { AdminHeader } from './AdminHeader';
import { AdminSidebar } from './AdminSidebar';

type AdminLayoutProps = {
  children: React.ReactNode;
  title?: string;
  subtitle?: string;
};

/**
 * Reusable full layout component for the Admin portal with responsive sidebar and top header.
 *
 * @param props - Layout properties wrapping child page content.
 * @returns Master Admin layout structure.
 */
export const AdminLayout = (props: AdminLayoutProps) => {
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  return (
    <div className="flex min-h-screen bg-[#FCF9F2] font-sans text-[#23272D] antialiased">
      <GlobalToastListener />
      {/* 1. Sidebar Navigation (Desktop fixed + Mobile Drawer) */}
      <AdminSidebar
        isOpen={isMobileSidebarOpen}
        onClose={() => {
          setIsMobileSidebarOpen(false);
        }}
      />

      {/* 2. Main Content Column */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Header Bar */}
        <AdminHeader
          title={props.title}
          subtitle={props.subtitle}
          onToggleSidebar={() => {
            setIsMobileSidebarOpen(true);
          }}
        />

        {/* Dynamic Page Content */}
        <main className="min-w-0 flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">{props.children}</main>
      </div>
    </div>
  );
};
