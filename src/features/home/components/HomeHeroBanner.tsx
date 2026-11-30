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
      avatarBg: '#FDE8E1',
      textColor: '#D95D4C',
      label: 'Chị Lan · còn 3 ngày',
      href: '/goi-y-qua?q=Chị+Lan+sinh+nhật',
    },
    {
      id: 'pill-2',
      avatar: 'MI',
      avatarBg: '#FDE8E1',
      textColor: '#D95D4C',
      label: 'Minh · kỷ niệm 25/10',
      href: '/goi-y-qua?q=Minh+kỷ+niệm',
    },
    {
      id: 'pill-3',
      avatar: 'MẸ',
      avatarBg: '#FDF3D8',
      textColor: '#7A5300',
      label: 'Mẹ · 20/10',
      href: '/goi-y-qua?q=Mẹ+20/10',
    },
  ];

  return (
    <section
      className={`relative overflow-hidden rounded-[28px] border border-[#ECE6DA] bg-white px-6 py-8 text-[#23272D] shadow-xs sm:px-10 sm:py-10 lg:px-12 ${
        props.className ?? ''
      }`}
    >
      <div className="relative z-10 flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
        {/* Cột trái: Lời chào, Tìm kiếm và Phím tắt sự kiện */}
        <div className="flex max-w-2xl flex-1 flex-col gap-4 sm:gap-5">
          <span className="inline-flex w-fit rounded-full bg-[#FDE8E1] px-3 py-1 text-xs font-bold text-[#D95D4C]">
            Gợi ý quà tặng chuẩn ý
          </span>

          <h1 className="text-3xl font-extrabold tracking-tight text-[#23272D] sm:text-4xl lg:text-5xl lg:leading-[1.12]">
            Chào {displayName}! Hôm nay tặng quà cho ai?
          </h1>

          {/* Thanh tìm kiếm trực quan kết nối trực tiếp với GiGi AI Matching */}
          <form
            onSubmit={handleSearchSubmit}
            className="relative flex h-14 w-full max-w-[560px] items-center rounded-full border border-[#ECE6DA] bg-[#FCF9F2] pr-1.5 pl-4 transition-colors focus-within:border-[#EF6B5B] focus-within:bg-white"
          >
            <SearchIcon size={20} className="shrink-0 text-[#7D828A]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
              }}
              placeholder="Tặng ai, dịp gì? VD: “Người yêu, 20/11, 500K”"
              className="w-full bg-transparent px-3 text-sm font-medium text-[#23272D] placeholder-[#7D828A] outline-none"
            />
            <button
              type="submit"
              className="inline-flex h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[#EF6B5B] px-5 text-sm font-medium text-white transition-colors hover:bg-[#D95D4C]"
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
                className="inline-flex items-center gap-2 rounded-full border border-[#ECE6DA] bg-[#FCF9F2] px-3 py-1.5 text-xs font-semibold text-[#23272D] transition-colors hover:border-[#EF6B5B] hover:bg-[#FDE8E1] sm:text-sm"
              >
                <span
                  style={{ backgroundColor: pill.avatarBg, color: pill.textColor }}
                  className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[10px] font-bold"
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
