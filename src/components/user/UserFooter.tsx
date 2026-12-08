import Link from 'next/link';
import { GigiMark } from '@/components/icons';
import { USER_SHELL_WIDTH_CLASS } from './UserPageContainer';

/**
 * Thanh chân trang 1 hàng tinh gọn cho các trang người dùng bật `showFooter`,
 * gióng thẳng mép với `UserHeader` và chỉ giữ các liên kết thật đang hoạt động.
 *
 * @param props - Class tuỳ chỉnh bổ sung cho thẻ footer.
 * @returns Footer 1 hàng tối giản của GiftMatch.
 */
export const UserFooter = (props: { className?: string }) => (
  <footer
    className={`mt-auto shrink-0 border-t border-gm-outline bg-white text-gm-ink ${props.className ?? ''}`}
  >
    <div
      className={`${USER_SHELL_WIDTH_CLASS} flex flex-col items-start justify-between gap-4 py-6 md:flex-row md:items-center`}
    >
      <Link
        href="/trang-chu"
        className="flex flex-wrap items-center gap-2.5 text-gm-ink no-underline"
      >
        <GigiMark size={28} />
        <span className="text-[15px] font-bold tracking-tight">
          Gift<span className="text-gm-primary">Match</span>
        </span>
        <span className="text-[13px] text-gm-ink-secondary">
          · Quà tặng có ý nghĩa cho người Việt
        </span>
      </Link>

      <nav aria-label="Liên kết chân trang" className="flex flex-wrap items-center gap-5">
        <Link
          href="/goi-y-qua"
          className="text-[13px] font-medium text-gm-ink-secondary no-underline transition-colors hover:text-gm-primary-ink"
        >
          Gợi ý quà
        </Link>
        <Link
          href="/kho-qua"
          className="text-[13px] font-medium text-gm-ink-secondary no-underline transition-colors hover:text-gm-primary-ink"
        >
          Kho quà
        </Link>
        <Link
          href="/nguoi-nhan"
          className="text-[13px] font-medium text-gm-ink-secondary no-underline transition-colors hover:text-gm-primary-ink"
        >
          Người nhận
        </Link>
        <Link
          href="/lich"
          className="text-[13px] font-medium text-gm-ink-secondary no-underline transition-colors hover:text-gm-primary-ink"
        >
          Lịch nhắc
        </Link>
        <Link
          href="/vi-xu"
          className="text-[13px] font-medium text-gm-ink-secondary no-underline transition-colors hover:text-gm-primary-ink"
        >
          Ví xu
        </Link>
      </nav>

      <p className="text-xs text-gm-ink-muted">© 2026 GiftMatch</p>
    </div>
  </footer>
);
