/**
 * Component HomeOccasionGifts: Lưới 2×3 gợi ý quà theo các dịp lễ lớn trong năm,
 * đếm ngược theo thời gian thực và hiển thị số lượng món quà thật từ SVC-2 (`catalog_db`).
 */

'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRightIcon } from '@/components/icons';
import type { DateTileTone } from '@/components/ui';
import { OccasionCard } from '@/components/ui';
import { catalogApi } from '@/features/catalog/services/catalogApi';
import type { OccasionSlug } from './OccasionIllustration';
import { OccasionIllustration } from './OccasionIllustration';

type OccasionDefinition = {
  slug: OccasionSlug;
  title: string;
  day: string;
  month: string;
  solarDay: number;
  solarMonth: number;
  subtitle: string;
  dateTileTone: DateTileTone;
  illustrationBgClass: string;
};

const OCCASION_DEFINITIONS: readonly OccasionDefinition[] = [
  {
    slug: 'giang-sinh',
    title: 'Giáng sinh',
    day: '24',
    month: 'THÁNG 12',
    solarDay: 24,
    solarMonth: 12,
    subtitle: 'Nến thơm, khăn len & hộp quà ấm áp',
    dateTileTone: 'pine',
    illustrationBgClass: 'bg-[#ECF8F1]',
  },
  {
    slug: 'tet',
    title: 'Tết Nguyên Đán',
    day: '01',
    month: 'TẾT ÂM',
    solarDay: 6,
    solarMonth: 2,
    subtitle: 'Trà thượng hạng, bánh mứt & giỏ quà biếu',
    dateTileTone: 'gold',
    illustrationBgClass: 'bg-[#FDF4D7]',
  },
  {
    slug: 'valentine',
    title: 'Lễ Tình nhân',
    day: '14',
    month: 'THÁNG 02',
    solarDay: 14,
    solarMonth: 2,
    subtitle: 'Trang sức tinh tế, nước hoa & thiệp viết tay',
    dateTileTone: 'rose',
    illustrationBgClass: 'bg-[#FCEEF1]',
  },
  {
    slug: '8-3',
    title: 'Quốc tế Phụ nữ',
    day: '08',
    month: 'THÁNG 03',
    solarDay: 8,
    solarMonth: 3,
    subtitle: 'Hoa tươi, mỹ phẩm & phụ kiện thanh lịch',
    dateTileTone: 'orchid',
    illustrationBgClass: 'bg-[#F3EFFD]',
  },
  {
    slug: '20-10',
    title: 'Phụ nữ Việt Nam',
    day: '20',
    month: 'THÁNG 10',
    solarDay: 20,
    solarMonth: 10,
    subtitle: 'Trà thảo mộc, yến sào & quà sức khỏe',
    dateTileTone: 'peach',
    illustrationBgClass: 'bg-[#FDF0E7]',
  },
  {
    slug: '20-11',
    title: 'Nhà giáo Việt Nam',
    day: '20',
    month: 'THÁNG 11',
    solarDay: 20,
    solarMonth: 11,
    subtitle: 'Bút ký, sổ khắc tên & trà tri ân',
    dateTileTone: 'sky',
    illustrationBgClass: 'bg-[#EDF4FB]',
  },
];

const computeDaysUntilHoliday = (day: number, month: number): number => {
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let next = new Date(now.getFullYear(), month - 1, day);
  if (next.getTime() < today.getTime()) {
    next = new Date(now.getFullYear() + 1, month - 1, day);
  }
  return Math.round((next.getTime() - today.getTime()) / 86_400_000);
};

const formatOccasionMeta = (liveCount: number | undefined): string => {
  if (typeof liveCount !== 'number') {
    return 'Khám phá kho quà';
  }
  if (liveCount >= 100) {
    return '100+ gợi ý quà thật';
  }
  return `${liveCount} gợi ý quà thật`;
};

const formatOccasionCountdown = (isClosest: boolean, daysUntil: number): string | undefined => {
  if (!isClosest) {
    return undefined;
  }
  if (daysUntil === 0) {
    return 'Hôm nay';
  }
  return `Còn ${daysUntil} ngày`;
};

/**
 * Hiển thị khu vực khám phá quà theo dịp lễ (2 hàng × 3 cột trên desktop) với số liệu thật.
 *
 * @param props - Class tuỳ chỉnh bổ sung.
 * @returns Section Quà theo dịp lễ.
 */
export const HomeOccasionGifts = (props: { className?: string }) => {
  const [countsBySlug, setCountsBySlug] = useState<Record<string, number>>({});

  useEffect(() => {
    let active = true;
    const loadCounts = async () => {
      const results = await Promise.allSettled(
        OCCASION_DEFINITIONS.map(async (item) => {
          const products = await catalogApi.listProducts({ tag: item.slug, limit: 100 });
          return [item.slug, products.length] as const;
        }),
      );

      if (!active) {
        return;
      }

      const nextCounts: Record<string, number> = {};
      for (const entry of results) {
        if (entry.status === 'fulfilled') {
          const [slug, count] = entry.value;
          nextCounts[slug] = count;
        }
      }
      setCountsBySlug(nextCounts);
    };

    void loadCounts();
    return () => {
      active = false;
    };
  }, []);

  const enriched = OCCASION_DEFINITIONS.map((item) => ({
    ...item,
    daysUntil: computeDaysUntilHoliday(item.solarDay, item.solarMonth),
  }));

  const minDays = Math.min(...enriched.map((item) => item.daysUntil));

  return (
    <section className={`flex flex-col gap-4 ${props.className ?? ''}`}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="flex flex-col gap-1">
          <h2 className="text-[22px] leading-7 font-bold text-gm-ink">Quà theo dịp lễ</h2>
          <p className="text-sm text-gm-ink-secondary">
            Chọn nhanh món quà hợp ý nghĩa cho từng dịp quan trọng trong năm
          </p>
        </div>

        <Link
          href="/kho-qua"
          className="inline-flex min-h-9 items-center gap-1.5 py-1.5 text-sm font-bold text-gm-primary-ink hover:underline"
        >
          <span>Xem tất cả dịp lễ</span>
          <ArrowRightIcon size={14} />
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {enriched.map((item) => {
          const isClosest = item.daysUntil === minDays;
          const metaLabel = formatOccasionMeta(countsBySlug[item.slug]);
          const countdownLabel = formatOccasionCountdown(isClosest, item.daysUntil);

          return (
            <OccasionCard
              key={item.slug}
              title={item.title}
              day={item.day}
              month={item.month}
              subtitle={item.subtitle}
              meta={metaLabel}
              isUpcoming={isClosest}
              countdownLabel={countdownLabel}
              dateTileTone={item.dateTileTone}
              illustration={<OccasionIllustration slug={item.slug} className="h-10 w-10" />}
              illustrationBgClass={item.illustrationBgClass}
              href={`/kho-qua?tag=${encodeURIComponent(item.slug)}`}
            />
          );
        })}
      </div>
    </section>
  );
};
