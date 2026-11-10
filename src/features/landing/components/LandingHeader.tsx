'use client';

import { useTranslations } from 'next-intl';
import Link from 'next/link';
import { useState } from 'react';
import { ArrowRightIcon, GigiMark } from '@/components/icons';
import { useAuth } from '@/features/auth/hooks/useAuth';

// Landing page navigation header matching Main-xepf.html.
// Features translucent white links over emerald hero and quick auth triggers.
export const LandingHeader = (props: { className?: string }) => {
  const t = useTranslations('LandingPage');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { isAuthenticated, user } = useAuth();

  return (
    <header
      className={`relative z-20 flex items-center justify-between gap-4 px-6 py-6 sm:px-12 ${
        props.className ?? ''
      }`}
    >
      {/* Brand Logo */}
      <Link
        href="/"
        aria-label={t('brand_name')}
        className="flex items-center gap-2.5 text-2xl font-bold tracking-tight text-white no-underline select-none"
      >
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white p-1 shadow-sm">
          <GigiMark size={32} />
        </div>
        <span>{t('brand_name')}</span>
      </Link>

      {/* Desktop Navigation Links */}
      <nav aria-label={t('nav_features')} className="hidden items-center gap-1 md:flex">
        <a
          href="#features"
          className="rounded-full px-3.5 py-2 text-[15px] font-bold text-white/90 no-underline transition-colors hover:bg-white/10 hover:text-white"
        >
          {t('nav_features')}
        </a>
        <a
          href="#fate"
          className="rounded-full px-3.5 py-2 text-[15px] font-bold text-white/90 no-underline transition-colors hover:bg-white/10 hover:text-white"
        >
          {t('nav_destiny')}
        </a>
        <a
          href="#price-scan"
          className="rounded-full px-3.5 py-2 text-[15px] font-bold text-white/90 no-underline transition-colors hover:bg-white/10 hover:text-white"
        >
          {t('nav_price_scan')}
        </a>
        <a
          href="#business"
          className="rounded-full px-3.5 py-2 text-[15px] font-bold text-white/90 no-underline transition-colors hover:bg-white/10 hover:text-white"
        >
          {t('nav_enterprise')}
        </a>
      </nav>

      {/* Desktop Auth Actions */}
      <div className="hidden items-center gap-4 sm:flex">
        {isAuthenticated ? (
          <Link
            href="/nguoi-nhan"
            className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-full border border-[#DAD6CE] bg-[#0E7C6B] px-4 text-sm font-bold text-white no-underline shadow-sm transition-transform hover:scale-105"
          >
            <span>Vào ứng dụng ({user?.name ?? 'Nguyễn An'})</span>
            <ArrowRightIcon size={16} />
          </Link>
        ) : (
          <>
            <Link
              href="/dang-nhap"
              className="text-[15px] font-bold text-white no-underline transition-opacity hover:opacity-80"
            >
              {t('sign_in')}
            </Link>
            <Link
              href="/dang-ky"
              className="inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-full border border-[#DAD6CE] bg-[#F2B544] px-4 text-sm font-bold text-[#1C1F26] no-underline shadow-[0_1px_2px_rgba(28,31,38,0.06),0_4px_14px_rgba(28,31,38,0.06)] transition-transform hover:scale-105"
            >
              <span>{t('start_free')}</span>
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
        className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/10 text-white md:hidden"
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
        <div className="absolute top-full right-6 left-6 z-30 mt-2 flex flex-col gap-2 rounded-2xl border border-white/20 bg-[#0A5F52] p-4 shadow-2xl md:hidden">
          <a
            href="#features"
            onClick={() => {
              setMobileMenuOpen(false);
            }}
            className="rounded-lg px-3 py-2 text-sm font-bold text-white hover:bg-white/10"
          >
            {t('nav_features')}
          </a>
          <a
            href="#fate"
            onClick={() => {
              setMobileMenuOpen(false);
            }}
            className="rounded-lg px-3 py-2 text-sm font-bold text-white hover:bg-white/10"
          >
            {t('nav_destiny')}
          </a>
          <a
            href="#price-scan"
            onClick={() => {
              setMobileMenuOpen(false);
            }}
            className="rounded-lg px-3 py-2 text-sm font-bold text-white hover:bg-white/10"
          >
            {t('nav_price_scan')}
          </a>
          <a
            href="#business"
            onClick={() => {
              setMobileMenuOpen(false);
            }}
            className="rounded-lg px-3 py-2 text-sm font-bold text-white hover:bg-white/10"
          >
            {t('nav_enterprise')}
          </a>
          <div className="my-1 border-t border-white/15" />
          <div className="flex flex-col gap-2 pt-1">
            <Link
              href="/dang-nhap"
              onClick={() => {
                setMobileMenuOpen(false);
              }}
              className="py-1.5 text-center font-bold text-white"
            >
              {t('sign_in')}
            </Link>
            <Link
              href="/dang-ky"
              onClick={() => {
                setMobileMenuOpen(false);
              }}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-[#F2B544] px-4 text-sm font-bold text-[#1C1F26]"
            >
              <span>{t('start_free')}</span>
              <ArrowRightIcon size={16} />
            </Link>
          </div>
        </div>
      )}
    </header>
  );
};
