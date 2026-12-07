/**
 * Component HomeHeroBanner: Banner mở đầu trang chủ người dùng (/trang-chu).
 *
 * Khớp bố cục Figma `Home / Trang chủ & Khám phá` (10:2536):
 * Lời chào cá nhân hóa, thanh tìm kiếm nhanh nối sang GiGi AI và linh vật GiGi.
 */

'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { ArrowRightIcon, SearchIcon } from '@/components/icons';
import { useAuth } from '@/features/auth/hooks/useAuth';

/**
 * Hiển thị banner chào mừng và thanh tìm quà nhanh trên Trang chủ.
 *
 * @param props - Class tuỳ chỉnh bổ sung cho khung section.
 * @returns Banner mở đầu trang chủ khớp thiết kế Figma.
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

  return (
    <section
      className={`relative overflow-hidden rounded-[24px] border border-gm-outline bg-white px-6 py-7 text-gm-ink sm:px-11 sm:py-9 ${
        props.className ?? ''
      }`}
    >
      <div className="relative z-10 flex flex-col justify-between gap-8 lg:flex-row lg:items-center">
        <div className="flex max-w-[640px] flex-1 flex-col gap-[18px]">
          <h1 className="text-2xl leading-tight font-extrabold tracking-tight text-gm-ink sm:text-[36px] sm:leading-[44px]">
            Chào {displayName}! Hôm nay tặng quà cho ai?
          </h1>

          <form
            onSubmit={handleSearchSubmit}
            className="relative flex h-14 w-full max-w-[560px] items-center rounded-full border border-gm-outline bg-gm-canvas pr-1.5 pl-[18px] transition-colors focus-within:border-gm-primary focus-within:bg-white"
          >
            <SearchIcon size={18} className="shrink-0 text-gm-ink-muted" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
              }}
              placeholder="Người yêu là nữ, dịp sinh nhật, 200k"
              aria-label="Mô tả người nhận và dịp tặng quà"
              className="w-full bg-transparent px-3 text-sm font-medium text-gm-ink placeholder-gm-ink-muted outline-none"
            />
            <button
              type="submit"
              className="inline-flex h-11 shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-gm-primary px-5 text-sm font-bold text-white transition-colors hover:bg-gm-primary-hover"
            >
              <span>Tìm quà</span>
              <ArrowRightIcon size={16} />
            </button>
          </form>
        </div>

        <div className="relative hidden shrink-0 justify-center md:flex lg:justify-end">
          <Image
            src="/assets/gigi-default.svg"
            alt="GiGi Mascot"
            width={190}
            height={190}
            className="h-[170px] w-[170px] sm:h-[190px] sm:w-[190px]"
            priority
          />
        </div>
      </div>
    </section>
  );
};
