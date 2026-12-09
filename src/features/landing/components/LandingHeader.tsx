'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowRightIcon, GigiMark } from '@/components/icons';
import { useAuth } from '@/features/auth/hooks/useAuth';

// Landing page navigation header matching Main-xepf.html.
// Features translucent white links over emerald hero and quick auth triggers.
export const LandingHeader = (props: { className?: string }) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { isAuthenticated, user } = useAuth();

  return (
    <header
      className={`relative z-20 flex items-center justify-between gap-4 px-6 py-3.5 sm:px-12 ${
        props.className ?? ''
      }`}
    >
      {/* Brand Logo */}
      <Link
        href="/"
        aria-label="GiftMatch"
        className="flex items-center gap-2.5 text-2xl font-bold tracking-tight text-[#23272D] no-underline select-none"
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#ECE6DA] bg-white p-1 shadow-xs">
          <GigiMark size={32} />
        </div>
        <span>
          Gift<span className="text-[#EF6B5B]">Match</span>
        </span>
      </Link>

      {/* Desktop Navigation Links */}
      <nav aria-label="Điều hướng trang giới thiệu" className="hidden items-center gap-1 md:flex">
        <a
          href="#tinh-nang"
          className="rounded-full px-3.5 py-2 text-[15px] font-bold text-[#23272D] no-underline transition-colors hover:bg-[#F3EFE6]"
        >
          Tính năng
        </a>
        <a
          href="#quy-trinh"
          className="rounded-full px-3.5 py-2 text-[15px] font-bold text-[#23272D] no-underline transition-colors hover:bg-[#F3EFE6]"
        >
          Quy trình
        </a>
        <a
          href="#lich-nhac"
          className="rounded-full px-3.5 py-2 text-[15px] font-bold text-[#23272D] no-underline transition-colors hover:bg-[#F3EFE6]"
        >
          Lịch nhắc
        </a>
        <a
          href="#bang-gia"
          className="rounded-full px-3.5 py-2 text-[15px] font-bold text-[#23272D] no-underline transition-colors hover:bg-[#F3EFE6]"
        >
          Bảng giá
        </a>
      </nav>

      {/* Desktop Auth Actions */}
      <div className="hidden items-center gap-4 sm:flex">
        {isAuthenticated ? (
          <Link
            href="/trang-chu"
            className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-full bg-[#EF6B5B] px-4 text-sm font-bold text-white no-underline shadow-sm transition-colors hover:bg-[#D95D4C]"
          >
            <span>Vào ứng dụng ({user?.name ?? 'Nguyễn An'})</span>
            <ArrowRightIcon size={16} />
          </Link>
        ) : (
          <>
            <Link
              href="/dang-nhap"
              className="text-[15px] font-bold text-[#23272D] no-underline transition-opacity hover:text-[#EF6B5B]"
            >
              Đăng nhập
            </Link>
            <Link
              href="/dang-ky"
              className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-full bg-[#EF6B5B] px-4 text-sm font-bold text-white no-underline shadow-[0_1px_2px_rgba(28,31,38,0.06),0_4px_14px_rgba(28,31,38,0.06)] transition-colors hover:bg-[#D95D4C]"
            >
              <span>Bắt đầu miễn phí</span>
              <ArrowRightIcon size={16} />
            </Link>
          </>
        )}
      </div>

      {/* Mobile Menu Button */}
      <button
        type="button"
        aria-label="Toggle menu"
        onClick={() => {
          setMobileMenuOpen(!mobileMenuOpen);
        }}
        className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#ECE6DA] bg-white text-[#23272D] md:hidden"
      >
        <svg
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          {mobileMenuOpen ? (
            <path d="M18 6L6 18M6 6l12 12" />
          ) : (
            <path d="M4 6h16M4 12h16M4 18h16" />
          )}
        </svg>
      </button>

      {/* Mobile Drawer Dropdown */}
      {mobileMenuOpen && (
        <>
          <div
            role="presentation"
            aria-hidden="true"
            onClick={() => {
              setMobileMenuOpen(false);
            }}
            className="fixed inset-0 z-20 bg-black/25 backdrop-blur-[1px] md:hidden"
          />
          <div className="absolute top-full right-6 left-6 z-30 mt-2 flex flex-col gap-2 rounded-2xl border border-[#ECE6DA] bg-white p-4 shadow-2xl md:hidden">
            <a
              href="#tinh-nang"
              onClick={() => {
                setMobileMenuOpen(false);
              }}
              className="rounded-lg px-3 py-2 text-sm font-bold text-[#23272D] hover:bg-[#FCF9F2]"
            >
              Tính năng
            </a>
            <a
              href="#quy-trinh"
              onClick={() => {
                setMobileMenuOpen(false);
              }}
              className="rounded-lg px-3 py-2 text-sm font-bold text-[#23272D] hover:bg-[#FCF9F2]"
            >
              Quy trình
            </a>
            <a
              href="#lich-nhac"
              onClick={() => {
                setMobileMenuOpen(false);
              }}
              className="rounded-lg px-3 py-2 text-sm font-bold text-[#23272D] hover:bg-[#FCF9F2]"
            >
              Lịch nhắc
            </a>
            <a
              href="#bang-gia"
              onClick={() => {
                setMobileMenuOpen(false);
              }}
              className="rounded-lg px-3 py-2 text-sm font-bold text-[#23272D] hover:bg-[#FCF9F2]"
            >
              Bảng giá
            </a>
            <div className="my-1 border-t border-[#ECE6DA]" />
            <div className="flex flex-col gap-2 pt-1">
              <Link
                href="/dang-nhap"
                onClick={() => {
                  setMobileMenuOpen(false);
                }}
                className="py-1.5 text-center font-bold text-[#23272D]"
              >
                Đăng nhập
              </Link>
              <Link
                href="/dang-ky"
                onClick={() => {
                  setMobileMenuOpen(false);
                }}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[#EF6B5B] px-4 text-sm font-bold text-white"
              >
                <span>Bắt đầu miễn phí</span>
                <ArrowRightIcon size={16} />
              </Link>
            </div>
          </div>
        </>
      )}
    </header>
  );
};
