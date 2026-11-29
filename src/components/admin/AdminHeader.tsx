'use client';

import Link from 'next/link';
import { BellIcon, SearchIcon, SparkleIcon } from '@/components/icons';

type AdminHeaderProps = {
  title?: string;
  subtitle?: string;
  onToggleSidebar?: () => void;
};

/**
 * Shared top header bar for Admin portal.
 *
 * @param props - Component properties including title and sidebar toggle handler.
 * @returns Responsive admin header element.
 */
export const AdminHeader = (props: AdminHeaderProps) => (
  <header className="sticky top-0 z-30 flex h-18 shrink-0 items-center justify-between border-b border-[#ECE6DA] bg-[#FCF9F2]/95 px-4 backdrop-blur-md sm:px-6 lg:px-8">
    {/* Left side: Hamburger button & Page Title */}
    <div className="flex items-center gap-3 sm:gap-4">
      {props.onToggleSidebar && (
        <button
          type="button"
          onClick={props.onToggleSidebar}
          className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#ECE6DA] bg-white text-[#23272D] hover:bg-[#F3EFE6] lg:hidden"
          aria-label="Mở menu quản trị"
        >
          {/* Hamburger SVG */}
          <svg
            className="h-5 w-5"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth="2"
            stroke="currentColor"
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
          <span className="hidden text-xs font-bold tracking-wider text-[#7D828A] uppercase sm:inline-block">
            Hệ thống GiftMatch
          </span>
          <span className="hidden text-xs text-[#7D828A] sm:inline-block">•</span>
          <h1 className="text-base font-extrabold text-[#23272D] sm:text-lg">
            {props.title ?? 'Bảng điều khiển Quản trị'}
          </h1>
        </div>
        {props.subtitle && <p className="text-xs font-medium text-[#7D828A]">{props.subtitle}</p>}
      </div>
    </div>

    {/* Center: Global Quick Search (desktop) */}
    <div className="hidden max-w-md flex-1 px-6 md:block">
      <div className="relative">
        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-[#7D828A]">
          <SearchIcon size={16} />
        </div>
        <input
          type="text"
          readOnly
          placeholder="Tìm kiếm nhanh dữ liệu, sản phẩm, người dùng... (Ctrl + K)"
          className="h-10 w-full rounded-full border border-[#ECE6DA] bg-white pr-12 pl-9 text-xs font-medium text-[#23272D] placeholder-[#7D828A] transition-all hover:border-[#EF6B5B]/40 focus:border-[#EF6B5B] focus:bg-white focus:outline-hidden"
        />
        <kbd className="pointer-events-none absolute inset-y-0 right-2 my-auto flex h-6 items-center rounded border border-[#ECE6DA] bg-[#FCF9F2] px-2 text-[10px] font-bold text-[#7D828A]">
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
        className="hidden items-center gap-1.5 rounded-full border border-[#ECE6DA] bg-white px-3 py-1.5 text-xs font-bold text-[#23272D] transition-colors hover:border-[#EF6B5B] hover:text-[#EF6B5B] sm:inline-flex"
      >
        <SparkleIcon size={14} />
        <span>Xem Website</span>
      </Link>

      {/* Notifications Button */}
      <button
        type="button"
        className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[#ECE6DA] bg-white text-[#23272D] transition-colors hover:bg-[#FCF9F2]"
        aria-label="Thông báo hệ thống"
      >
        <BellIcon size={18} />
        <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-[#EF6B5B] ring-2 ring-white" />
      </button>

      {/* Divider */}
      <div className="h-6 w-px bg-[#ECE6DA]" />

      {/* Admin User Profile */}
      <div className="flex items-center gap-2.5">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#EF6B5B] text-xs font-black tracking-wider text-white shadow-sm">
          AD
        </div>

        <div className="hidden flex-col text-left xl:flex">
          <span className="text-xs font-extrabold text-[#23272D]">Admin Master</span>
          <span className="text-[10px] font-bold text-[#EF6B5B]">Quản trị viên cấp cao</span>
        </div>
      </div>
    </div>
  </header>
);
