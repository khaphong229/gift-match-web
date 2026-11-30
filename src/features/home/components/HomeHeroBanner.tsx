/**
 * Component HomeHeroBanner: Banner mở đầu trang chủ người dùng sau khi đăng nhập.
 *
 * Khớp giao diện V1-Home.html với nền xanh ngọc emerald, thanh tìm kiếm nhanh
 * "Tặng ai, dịp gì?", các huy hiệu sự kiện gần nhất và linh vật GiGi.
 */

'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ArrowRightIcon, SearchIcon } from '@/components/icons';
import { useAuth } from '@/features/auth/hooks/useAuth';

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

  const quickPills = [
    {
      id: 'pill-1',
      avatar: 'LN',
      avatarBg: '#4F5BD5',
      textColor: '#FFFFFF',
      label: 'Chị Lan · còn 3 ngày',
      href: '/goi-y-qua?q=Chị+Lan+sinh+nhật',
    },
    {
      id: 'pill-2',
      avatar: 'MI',
      avatarBg: '#8FD3C7',
      textColor: '#1C1F26',
      label: 'Minh · kỷ niệm 25/10',
      href: '/goi-y-qua?q=Minh+kỷ+niệm',
    },
    {
      id: 'pill-3',
      avatar: 'MẸ',
      avatarBg: '#F2B544',
      textColor: '#1C1F26',
      label: 'Mẹ · 20/10',
      href: '/goi-y-qua?q=Mẹ+20/10',
    },
  ];

  return (
    <section
      className={`relative overflow-hidden rounded-[36px] bg-[#0E7C6B] px-6 py-8 text-white shadow-lg sm:px-10 sm:py-10 lg:px-12 ${
        props.className ?? ''
      }`}
    >
      {/* Nền đồ họa SVG uốn lượn trang trí */}
      <svg
        width="1200"
        height="300"
        viewBox="0 0 1200 300"
        aria-hidden="true"
        className="pointer-events-none absolute top-0 left-0 h-full w-full opacity-80"
      >
        <circle cx="1030" cy="150" r="190" fill="#0A5F52" />
        <circle cx="1150" cy="40" r="44" fill="#F2B544" />
        <path
          d="M560 280 C 700 200 820 300 960 230"
          fill="none"
          stroke="#8FD3C7"
          strokeWidth="2"
          opacity=".5"
        />
      </svg>

      <div className="relative z-10 flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
        {/* Cột trái: Lời chào, Tìm kiếm và Phím tắt sự kiện */}
        <div className="flex max-w-2xl flex-1 flex-col gap-4 sm:gap-5">
          <span className="text-xs font-bold tracking-[0.14em] text-[#F2B544] uppercase sm:text-sm">
            Gợi ý quà tặng chuẩn ý
          </span>

          <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-5xl lg:leading-[1.12]">
            Chào {displayName}! Hôm nay tặng quà cho ai?
          </h1>

          {/* Thanh tìm kiếm trực quan kết nối trực tiếp với GiGi AI Matching */}
          <form
            onSubmit={handleSearchSubmit}
            className="relative flex h-14 w-full max-w-[560px] items-center rounded-full bg-white pr-1.5 pl-4 shadow-xl"
          >
            <SearchIcon size={20} className="shrink-0 text-[#5B6170]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
              }}
              placeholder="Tặng ai, dịp gì? VD: “Người yêu, 20/11, 500K”"
              className="w-full bg-transparent px-3 text-sm font-semibold text-[#1C1F26] placeholder-[#5B6170] outline-none"
            />
            <button
              type="submit"
              className="inline-flex h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[#F2B544] px-5 text-sm font-bold text-[#1C1F26] transition-transform hover:scale-105 active:scale-95"
            >
              <span>Tìm quà</span>
              <ArrowRightIcon size={16} />
            </button>
          </form>

          {/* Các huy hiệu sự kiện gần kề của người thân */}
          <div className="flex flex-wrap gap-2 pt-1">
            {quickPills.map((pill) => (
              <Link
                key={pill.id}
                href={pill.href}
                className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3 py-1.5 text-xs font-bold text-white backdrop-blur-xs transition-colors hover:bg-white/25 sm:text-sm"
              >
                <span
                  style={{ backgroundColor: pill.avatarBg, color: pill.textColor }}
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-black"
                >
                  {pill.avatar}
                </span>
                <span>{pill.label}</span>
              </Link>
            ))}
          </div>
        </div>

        {/* Cột phải: Linh vật GiGi Default Mascot */}
        <div className="relative hidden shrink-0 justify-center md:flex lg:justify-end">
          <Image
            src="/assets/gigi-default.svg"
            alt="GiGi Mascot"
            width={210}
            height={210}
            className="w-[170px] drop-shadow-xl sm:w-[190px] lg:w-[220px]"
            priority
          />
        </div>
      </div>
    </section>
  );
};
