'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { ArrowRightIcon } from '@/components/icons';

type ThemeId = 'stars' | 'jade' | 'sun' | 'clay';

type ThemeConfig = {
  id: ThemeId;
  bgCard: string;
  textColor: string;
  subtextColor: string;
  accentTextColor: string;
  pillClass: string;
  borderColor: string;
  accentBadge: string;
  accentBadgeText: string;
  thumbnailBg: string;
  thumbnailCircleBg: string;
};

const DEFAULT_THEME: ThemeConfig = {
  id: 'stars',
  bgCard: 'bg-[#23272D]',
  textColor: 'text-white',
  subtextColor: 'text-[#F3EFE6]',
  accentTextColor: 'text-[#F2B544]',
  pillClass: 'bg-white/12 text-white',
  borderColor: 'border-[#FDF3D8]/50',
  accentBadge: 'bg-[#FDF3D8]',
  accentBadgeText: 'text-[#23272D]',
  thumbnailBg: 'bg-[#23272D]',
  thumbnailCircleBg: 'bg-[#FDF3D8]',
};

const THEMES: ThemeConfig[] = [
  DEFAULT_THEME,
  {
    id: 'jade',
    bgCard: 'bg-[#EF6B5B]',
    textColor: 'text-white',
    subtextColor: 'text-[#FDE8E1]',
    accentTextColor: 'text-[#FDF3D8]',
    pillClass: 'bg-white/18 text-white',
    borderColor: 'border-[#FDE8E1]/70',
    accentBadge: 'bg-[#FDE8E1]',
    accentBadgeText: 'text-[#D95D4C]',
    thumbnailBg: 'bg-[#EF6B5B]',
    thumbnailCircleBg: 'bg-[#FDE8E1]',
  },
  {
    id: 'sun',
    bgCard: 'bg-[#FDF3D8]',
    textColor: 'text-[#23272D]',
    subtextColor: 'text-[#4B5058]',
    accentTextColor: 'text-[#7A5300]',
    pillClass: 'border border-[#ECE6DA] bg-white/85 text-[#23272D]',
    borderColor: 'border-[#ECE6DA]',
    accentBadge: 'bg-[#EF6B5B]',
    accentBadgeText: 'text-white',
    thumbnailBg: 'bg-[#FDF3D8]',
    thumbnailCircleBg: 'bg-[#EF6B5B]',
  },
  {
    id: 'clay',
    bgCard: 'bg-[#FDE8E1]',
    textColor: 'text-[#23272D]',
    subtextColor: 'text-[#4B5058]',
    accentTextColor: 'text-[#D95D4C]',
    pillClass: 'border border-[#ECE6DA] bg-white/85 text-[#23272D]',
    borderColor: 'border-[#D95D4C]/40',
    accentBadge: 'bg-[#D95D4C]',
    accentBadgeText: 'text-white',
    thumbnailBg: 'bg-[#FDE8E1]',
    thumbnailCircleBg: 'bg-[#D95D4C]',
  },
];

/**
 * Maps preview gift card theme ID to its Vietnamese label.
 *
 * @param themeId - Gift card theme identifier.
 * @returns Vietnamese theme name.
 */
const getThemeLabel = (themeId: ThemeId): string => {
  switch (themeId) {
    case 'stars': {
      return 'Trời sao';
    }
    case 'jade': {
      return 'Ngọc bích';
    }
    case 'sun': {
      return 'Kem nắng';
    }
    case 'clay': {
      return 'Hồng đất';
    }
    default: {
      return 'Trời sao';
    }
  }
};

// Interactive Gift Card section matching Main-xepf.html with 3D tilted card preview and theme switcher.
export const GiftCardPreviewSection = (props: { className?: string }) => {
  const [activeThemeId, setActiveThemeId] = useState<ThemeId>('stars');

  const activeTheme = THEMES.find((theme) => theme.id === activeThemeId) ?? DEFAULT_THEME;

  return (
    <section
      className={`mx-auto max-w-[1440px] px-6 py-6 sm:px-12 lg:px-20 ${props.className ?? ''}`}
    >
      <div className="flex flex-col items-center gap-12 rounded-[36px] border border-[#ECE6DA] bg-white p-8 shadow-[0_14px_34px_rgba(35,39,45,0.06)] lg:flex-row lg:gap-14 lg:p-12">
        {/* Left: 3D Stacked Card Preview */}
        <div className="relative h-[360px] w-full max-w-[570px] shrink-0 sm:h-[400px]">
          {/* Back Card 1 (Butter Yellow) */}
          <div className="absolute top-10 left-8 h-[310px] w-full max-w-[520px] rotate-[5deg] rounded-[26px] border border-[#ECE6DA] bg-[#FDF3D8] shadow-[0_14px_30px_rgba(35,39,45,0.08)] sm:h-[350px] sm:max-w-[560px]" />

          {/* Back Card 2 (White) */}
          <div className="absolute top-6 left-4 h-[310px] w-full max-w-[520px] rotate-[2deg] rounded-[26px] border border-[#ECE6DA] bg-white shadow-[0_14px_34px_rgba(28,31,38,0.08)] sm:h-[350px] sm:max-w-[560px]" />

          {/* Front Card (Active theme) */}
          <div
            className={`absolute top-2 left-0 h-[320px] w-full max-w-[530px] -rotate-[3deg] overflow-hidden rounded-[26px] p-6 shadow-[0_30px_70px_rgba(20,33,61,0.45)] transition-colors duration-500 sm:h-[360px] sm:max-w-[570px] sm:p-8 ${activeTheme.bgCard}`}
          >
            {/* Star Constellation Overlay */}
            <svg
              width="620"
              height="380"
              viewBox="0 0 620 380"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-80"
            >
              <circle cx="261" cy="379" r="1.4" fill="#FFFFFF" opacity="0.9" />
              <circle cx="542" cy="14" r="1.8" fill="#FFFFFF" opacity="0.4" />
              <circle cx="53" cy="80" r="0.8" fill="#FFFFFF" opacity="0.6" />
              <circle cx="480" cy="126" r="1.8" fill="#FFFFFF" opacity="0.9" />
              <circle cx="104" cy="293" r="1" fill="#FFFFFF" opacity="0.4" />
              <circle cx="221" cy="208" r="1.4" fill="#FFFFFF" opacity="0.4" />
              <circle cx="398" cy="81" r="0.8" fill="#FFFFFF" opacity="0.4" />
              <circle cx="540" cy="60" r="34" fill="#F2B544" opacity="0.3" />
              <path
                d="M-20 330 C 140 270 260 360 420 300 S 620 300 660 260"
                fill="none"
                stroke="#F2B544"
                strokeWidth="1.5"
                opacity=".7"
              />
              <path
                d="M-20 350 C 160 300 280 380 440 320 S 620 330 660 290"
                fill="none"
                stroke="#FDE8E1"
                strokeWidth="1.2"
                opacity=".5"
              />
            </svg>

            {/* Inset Border */}
            <div
              className={`pointer-events-none absolute inset-3 rounded-[18px] border-[1.5px] ${activeTheme.borderColor}`}
            />

            {/* Card Content */}
            <div
              className={`relative z-10 flex flex-col gap-3 pr-28 sm:pr-32 ${activeTheme.textColor}`}
            >
              <span
                className={`text-[11px] font-bold tracking-[0.18em] uppercase sm:text-xs ${activeTheme.accentTextColor}`}
              >
                GỬI CHỊ LAN · 03.10
              </span>
              <div className="font-serif text-2xl leading-tight font-bold tracking-tight sm:text-[32px]">
                Tuổi mới cân bằng & an yên, chị nhé!
              </div>
              <div
                className={`font-serif text-xs leading-relaxed italic sm:text-sm ${activeTheme.subtextColor}`}
              >
                Cảm ơn chị đã luôn tin và dẫn dắt cả team. Chén trà ấm cho những ngày bận rộn của
                chị.
              </div>
              <div className={`text-xs font-bold sm:text-sm ${activeTheme.accentTextColor}`}>
                — Vincent & team Marketing
              </div>
            </div>

            {/* Bottom Attached Gift Badge */}
            <div
              className={`absolute bottom-6 left-6 z-10 flex items-center gap-2.5 rounded-full py-1.5 pr-3.5 pl-2 ${activeTheme.pillClass}`}
            >
              <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#FDF3D8] text-[#23272D]">
                <svg
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M5 10h12v4a6 6 0 0 1-12 0Z" />
                  <path d="M17 11h1.5a2.5 2.5 0 0 1 0 5H17" />
                  <path d="M9 7c0-1.5 1.5-1.5 1.5-3M13 7c0-1.5 1.5-1.5 1.5-3" />
                </svg>
              </span>
              <span className="text-xs font-bold sm:text-[13px]">
                Kèm quà: Trà Shan Tuyết hộp gỗ
              </span>
            </div>

            {/* Circular Touch To Open Badge */}
            <div
              className={`absolute right-6 bottom-6 z-10 flex h-16 w-16 flex-col items-center justify-center rounded-full shadow-[0_0_0_4px_rgba(242,181,68,0.25)] sm:h-[72px] sm:w-[72px] ${activeTheme.accentBadge} ${activeTheme.accentBadgeText}`}
            >
              <span className="text-[11px] leading-none font-extrabold">CHẠM</span>
              <span className="text-[11px] leading-none font-extrabold">ĐỂ MỞ</span>
            </div>

            {/* Mascot in the corner */}
            <div className="absolute top-6 right-4 z-10 h-24 w-24 sm:h-28 sm:w-28">
              <Image
                src="/assets/gigi-happy.svg"
                alt=""
                width={112}
                height={112}
                className="h-full w-full"
              />
            </div>
          </div>
        </div>

        {/* Right: Section Description & Theme Picker */}
        <div className="flex flex-1 flex-col gap-5">
          <span className="text-xs font-bold tracking-[0.12em] text-[#EF6B5B] uppercase sm:text-sm">
            GIFT CARD · KÈM THEO MÓN QUÀ
          </span>
          <h2 className="text-3xl font-extrabold tracking-tight text-[#23272D] sm:text-4xl lg:text-[40px] lg:leading-[44px]">
            Món quà nào cũng xứng đáng một tấm thiệp
          </h2>
          <p className="text-sm leading-relaxed font-medium text-[#7D828A] sm:text-base">
            Chọn mẫu, GiGi viết sẵn lời chúc hợp tính cách người nhận, gắn món quà đã mua — hẹn giờ
            gửi qua link hoặc email, mở ra là thấy tấm lòng.
          </p>

          {/* Theme Palette Buttons */}
          <div className="flex flex-wrap gap-3.5 pt-1">
            {THEMES.map((theme) => {
              const isSelected = activeThemeId === theme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => {
                    setActiveThemeId(theme.id);
                  }}
                  className="group flex cursor-pointer flex-col items-center gap-1.5"
                >
                  <div
                    className={`relative h-[56px] w-[80px] overflow-hidden rounded-xl transition-all ${
                      isSelected
                        ? 'ring-2 ring-[#EF6B5B] ring-offset-2'
                        : 'shadow-md group-hover:scale-105'
                    } ${theme.thumbnailBg}`}
                  >
                    <div className="absolute top-2.5 left-2 h-1.5 w-8 rounded-full bg-white/80" />
                    <div className="absolute top-5 left-2 h-1 w-12 rounded-full bg-white/50" />
                    <div
                      className={`absolute -right-2 -bottom-2 h-7 w-7 rounded-full ${theme.thumbnailCircleBg}`}
                    />
                  </div>
                  <span
                    className={`text-xs font-bold ${
                      isSelected ? 'text-[#EF6B5B]' : 'text-[#23272D]'
                    }`}
                  >
                    {getThemeLabel(theme.id)}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Action CTA */}
          <div className="pt-2">
            <Link
              href="/dang-ky"
              className="inline-flex h-12 items-center gap-2 rounded-full bg-[#EF6B5B] px-6 text-sm font-bold text-white no-underline transition-all hover:bg-[#D95D4C]"
            >
              <span>Tự thiết kế thiệp</span>
              <ArrowRightIcon size={16} />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};
