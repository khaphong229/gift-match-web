/**
 * Component HomeHeroBanner: Banner mở đầu trang chủ người dùng (/trang-chu).
 *
 * Kết hợp trong lưới Bento 2:1 cùng HomeDailyQuests:
 * Lời chào cá nhân hóa, thanh tìm kiếm nhanh nối sang GiGi AI, gợi ý nhanh và linh vật GiGi.
 */

'use client';

import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ArrowRightIcon, GigiMascot, SearchIcon, SparkleIcon } from '@/components/icons';
import { useAuth } from '@/features/auth/hooks/useAuth';

type QuickPromptItem = {
  label: string;
  query: string;
};

const QUICK_PROMPTS: readonly QuickPromptItem[] = [
  {
    label: 'Sinh nhật người yêu',
    query: 'Người yêu là nữ, dịp sinh nhật, 300k',
  },
  {
    label: 'Quà biếu sếp',
    query: 'Sếp, quà cảm ơn tinh tế, 500k',
  },
  {
    label: 'Quà tặng mẹ',
    query: 'Mẹ, quà sức khỏe ấm áp, 500k',
  },
];

/**
 * Hiển thị banner chào mừng, thanh tìm quà nhanh, gợi ý mẫu và linh vật GiGi trên Trang chủ.
 *
 * @param props - Class tuỳ chỉnh bổ sung cho khung section.
 * @returns Banner mở đầu trang chủ cân đối trong bố cục Bento 2:1.
 */
export const HomeHeroBanner = (props: { className?: string }) => {
  const router = useRouter();
  const { user } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');

  const displayName = user?.firstName ?? user?.name ?? 'bạn';

  const handleSearchSubmit = (e?: React.SyntheticEvent<HTMLFormElement>) => {
    e?.preventDefault();
    const query = searchQuery.trim();
    if (query) {
      router.push(`/goi-y-qua?q=${encodeURIComponent(query)}`);
    } else {
      router.push('/goi-y-qua');
    }
  };

  const handleSelectQuickPrompt = (query: string) => {
    router.push(`/goi-y-qua?q=${encodeURIComponent(query)}`);
  };

  return (
    <section
      className={`relative flex h-full flex-col justify-center overflow-hidden rounded-[24px] border border-gm-outline bg-white px-6 py-6 text-gm-ink sm:px-8 sm:py-7 ${
        props.className ?? ''
      }`}
    >
      {/* Nền trang trí ấm nhẹ bên phải để khung GiGi liền mạch với phần nội dung */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-0 hidden w-64 overflow-hidden sm:block"
      >
        <svg
          width="256"
          height="320"
          viewBox="0 0 288 320"
          fill="none"
          aria-hidden="true"
          preserveAspectRatio="xMidYMid slice"
          className="h-full w-full"
        >
          <circle cx="228" cy="164" r="106" fill="#FDE8E1" opacity="0.7" />
          <circle cx="244" cy="66" r="30" fill="#FDF3D8" opacity="0.9" />
          <circle cx="118" cy="266" r="16" fill="#F3EFE6" />
          <path
            d="M72 292 C 138 244 190 264 276 220"
            stroke="#ECE6DA"
            strokeWidth="1.75"
            strokeLinecap="round"
          />
        </svg>
      </div>

      <div className="relative z-10 flex flex-col justify-between gap-6 sm:flex-row sm:items-center lg:gap-10">
        <div className="flex min-w-0 flex-1 flex-col gap-3.5 sm:max-w-[480px] xl:max-w-[520px]">
          <span className="inline-flex w-fit items-center gap-1.5 rounded-full border border-gm-outline bg-gm-primary-soft px-3 py-1 text-xs font-bold text-gm-primary-ink">
            <SparkleIcon size={13} />
            <span>Trợ lý chọn quà AI</span>
          </span>

          <div className="flex flex-col gap-1.5">
            <h1 className="text-2xl leading-8 font-extrabold tracking-tight text-balance text-gm-ink sm:text-[26px] sm:leading-[34px] xl:text-[27px] xl:leading-[36px]">
              Chào {displayName}! Hôm nay tặng quà cho ai?
            </h1>
            <p className="max-w-[468px] text-sm leading-5 text-pretty text-gm-ink-secondary">
              Nhập người nhận, dịp tặng và ngân sách để GiGi gợi ý món quà kèm lời nhắn ý nghĩa.
            </p>
          </div>

          <form
            onSubmit={handleSearchSubmit}
            className="relative flex w-full max-w-[484px] flex-col gap-2.5 rounded-2xl border border-gm-outline bg-gm-canvas p-2.5 transition-colors focus-within:border-gm-primary focus-within:bg-white sm:h-13 sm:flex-row sm:items-center sm:gap-0 sm:rounded-full sm:py-0 sm:pr-1.5 sm:pl-4"
          >
            <div className="flex min-w-0 flex-1 items-center pl-1.5 sm:pl-0">
              <SearchIcon size={18} className="shrink-0 text-gm-ink-muted" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                }}
                placeholder="Người yêu là nữ, dịp sinh nhật, 200k"
                aria-label="Mô tả người nhận và dịp tặng quà"
                className="min-h-10 w-full min-w-0 bg-transparent px-2.5 text-base font-medium text-gm-ink placeholder-gm-ink-muted outline-none sm:min-h-0 sm:px-3 sm:text-sm"
              />
            </div>
            <button
              type="submit"
              className="inline-flex h-10 w-full shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-gm-primary px-4.5 text-sm font-bold text-white transition-colors hover:bg-gm-primary-hover sm:w-auto"
            >
              <span>Tìm quà</span>
              <ArrowRightIcon size={16} />
            </button>
          </form>

          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            <span className="text-xs font-semibold text-gm-ink-muted">Gợi ý:</span>
            {QUICK_PROMPTS.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  handleSelectQuickPrompt(item.query);
                }}
                className="inline-flex cursor-pointer items-center rounded-full border border-gm-outline bg-gm-canvas px-3 py-1 text-xs font-semibold text-gm-ink-secondary transition-colors hover:border-gm-primary/50 hover:bg-gm-primary-soft hover:text-gm-primary-ink"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>

        <div className="relative hidden shrink-0 flex-col items-center justify-center gap-1.5 sm:flex sm:pr-1 xl:pr-2">
          <span className="inline-flex items-center gap-1 rounded-full border border-gm-border-gold bg-gm-coin-soft px-2.5 py-0.5 text-[11px] font-bold text-gm-coin-ink">
            Hỏi GiGi ngay
          </span>
          <GigiMascot
            variant="default"
            size={164}
            alt="GiGi Mascot"
            className="h-[140px] w-[140px] xl:h-[164px] xl:w-[164px]"
          />
        </div>
      </div>
    </section>
  );
};
