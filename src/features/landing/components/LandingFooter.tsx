/**
 * Footer tinh gọn 1 hàng cho trang Landing Page công khai (Figma 121:3319).
 */

import Link from 'next/link';
import { GigiMark } from '@/components/icons';

/**
 * Hiển thị thanh Footer 1 hàng tối giản của GiftMatch trên trang giới thiệu.
 *
 * @param props - Class tuỳ chỉnh bổ sung cho thẻ footer.
 * @returns Thanh Footer gồm thương hiệu, 4 liên kết chính và bản quyền.
 */
export const LandingFooter = (props: { className?: string }) => (
  <footer className={`border-t border-gm-outline bg-white text-gm-ink ${props.className ?? ''}`}>
    <div className="mx-auto flex max-w-[1220px] flex-col items-start justify-between gap-5 px-6 py-7 sm:px-12 md:flex-row md:items-center lg:px-0">
      {/* Thương hiệu */}
      <div className="flex flex-wrap items-center gap-2.5">
        <GigiMark size={28} />
        <span className="text-[15px] font-bold tracking-tight text-gm-ink">
          Gift<span className="text-gm-primary">Match</span>
        </span>
        <span className="text-[13px] text-gm-ink-secondary">
          · Quà tặng có ý nghĩa cho người Việt
        </span>
      </div>

      {/* 4 Liên kết nhanh */}
      <nav
        aria-label="Liên kết chân trang"
        className="flex flex-wrap items-center gap-x-5 gap-y-1 sm:gap-6"
      >
        <a
          href="#quy-trinh"
          className="inline-flex min-h-9 items-center py-1.5 text-[13px] font-medium text-gm-ink-secondary no-underline transition-colors hover:text-gm-primary-ink"
        >
          Gợi ý quà
        </a>
        <Link
          href="/dang-nhap"
          className="inline-flex min-h-9 items-center py-1.5 text-[13px] font-medium text-gm-ink-secondary no-underline transition-colors hover:text-gm-primary-ink"
        >
          Kho quà
        </Link>
        <a
          href="#lich-nhac"
          className="inline-flex min-h-9 items-center py-1.5 text-[13px] font-medium text-gm-ink-secondary no-underline transition-colors hover:text-gm-primary-ink"
        >
          Lịch nhắc dịp
        </a>
        <a
          href="#bang-gia"
          className="inline-flex min-h-9 items-center py-1.5 text-[13px] font-medium text-gm-ink-secondary no-underline transition-colors hover:text-gm-primary-ink"
        >
          Bảng giá
        </a>
      </nav>

      {/* Bản quyền */}
      <p className="text-xs text-gm-ink-muted">© 2026 GiftMatch</p>
    </div>
  </footer>
);
