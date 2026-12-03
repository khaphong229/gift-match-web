import Link from 'next/link';
import { GigiMark } from '@/components/icons';

// Standard User Footer for GiftMatch pages conforming to HTML mockups. / export const
export const UserFooter = (props: { className?: string }) => {
  const currentYear = new Date().getFullYear();

  return (
    <footer
      className={`mt-auto shrink-0 border-t border-[#ECE6DA] bg-white px-6 py-12 text-[#23272D] sm:px-12 lg:px-28 ${
        props.className ?? ''
      }`}
    >
      <div className="mx-auto flex max-w-7xl flex-col items-start justify-between gap-10 md:flex-row md:gap-16 lg:gap-20">
        {/* Brand Information Column */}
        <div className="flex max-w-sm flex-col gap-3.5">
          <Link
            href="/dashboard"
            className="flex items-center gap-2.5 text-2xl font-bold tracking-[-0.02em] text-[#23272D] no-underline"
          >
            <GigiMark size={32} />
            <span>
              Gift<span className="text-[#EF6B5B]">Match</span>
            </span>
          </Link>
          <p className="m-0 text-xs leading-relaxed text-[#7D828A] sm:text-[13px]">
            Gợi ý quà tặng phù hợp và có ý nghĩa. Gift Coin không quy đổi ra tiền mặt. Giá & tồn kho
            lấy từ sàn đối tác.
          </p>
        </div>

        {/* Links Navigation Columns */}
        <div className="grid w-full grid-cols-2 gap-8 sm:grid-cols-3 sm:gap-14 md:w-auto">
          {/* Column 1: Sản phẩm */}
          <div className="flex flex-col gap-2.5">
            <span className="text-sm font-bold tracking-wide text-[#23272D]">Sản phẩm</span>
            <Link
              href="/dashboard/recipients/form"
              className="text-sm font-medium text-[#7D828A] transition-colors hover:text-[#EF6B5B]"
            >
              Gợi ý quà
            </Link>
            <Link
              href="/dashboard/nguoi-nhan"
              className="text-sm font-medium text-[#7D828A] transition-colors hover:text-[#EF6B5B]"
            >
              Gift CRM
            </Link>
            <Link
              href="/dashboard/calendar"
              className="text-sm font-medium text-[#7D828A] transition-colors hover:text-[#EF6B5B]"
            >
              Lịch nhắc
            </Link>
            <Link
              href="/dashboard/price-scan"
              className="text-sm font-medium text-[#7D828A] transition-colors hover:text-[#EF6B5B]"
            >
              Soi giá
            </Link>
          </div>

          {/* Column 2: Khám phá */}
          <div className="flex flex-col gap-2.5">
            <span className="text-sm font-bold tracking-wide text-[#23272D]">Khám phá</span>
            <Link
              href="/dashboard/fortune/zodiac"
              className="text-sm font-medium text-[#7D828A] transition-colors hover:text-[#EF6B5B]"
            >
              Cung hoàng đạo
            </Link>
            <Link
              href="/dashboard/fortune/numerology"
              className="text-sm font-medium text-[#7D828A] transition-colors hover:text-[#EF6B5B]"
            >
              Thần số học
            </Link>
            <Link
              href="/dashboard/fortune/tarot"
              className="text-sm font-medium text-[#7D828A] transition-colors hover:text-[#EF6B5B]"
            >
              Tarot
            </Link>
            <Link
              href="/dashboard/seasons"
              className="text-sm font-medium text-[#7D828A] transition-colors hover:text-[#EF6B5B]"
            >
              Mùa 20/10
            </Link>
          </div>

          {/* Column 3: GiftMatch */}
          <div className="col-span-2 flex flex-col gap-2.5 sm:col-span-1">
            <span className="text-sm font-bold tracking-wide text-[#23272D]">GiftMatch</span>
            <Link
              href="/dashboard/wallet"
              className="text-sm font-medium text-[#7D828A] transition-colors hover:text-[#EF6B5B]"
            >
              Tất cả tính năng
            </Link>
            <Link
              href="/enterprise"
              className="text-sm font-medium text-[#7D828A] transition-colors hover:text-[#EF6B5B]"
            >
              Doanh nghiệp
            </Link>
            <Link
              href="/terms"
              className="text-sm font-medium text-[#7D828A] transition-colors hover:text-[#EF6B5B]"
            >
              Điều khoản
            </Link>
            <Link
              href="/privacy"
              className="text-sm font-medium text-[#7D828A] transition-colors hover:text-[#EF6B5B]"
            >
              Quyền riêng tư
            </Link>
          </div>
        </div>
      </div>

      {/* Bottom Sub-bar */}
      <div className="mx-auto mt-10 flex max-w-7xl flex-col items-center justify-between gap-4 border-t border-[#ECE6DA] pt-6 text-xs text-[#7D828A] sm:flex-row">
        <div
          suppressHydrationWarning
        >{`© ${currentYear} GiftMatch. Nền tảng gợi ý quà thông minh cho người Việt.`}</div>
        <div>Made with ❤️ for Vietnam</div>
      </div>
    </footer>
  );
};
