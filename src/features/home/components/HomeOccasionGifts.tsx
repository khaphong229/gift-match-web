/**
 * Component HomeOccasionGifts: Lưới 2×3 gợi ý quà theo các dịp lễ lớn trong năm.
 *
 * Khớp thiết kế `Quà theo dịp lễ` & `OccasionTile` trên Figma.
 */

'use client';

import Link from 'next/link';
import { ArrowRightIcon } from '@/components/icons';
import { OccasionCard } from '@/components/ui';

type OccasionTileItem = {
  slug: string;
  title: string;
  day: string;
  month: string;
  subtitle: string;
  meta: string;
  isUpcoming?: boolean;
  countdownLabel?: string;
};

const OCCASION_TILES: readonly OccasionTileItem[] = [
  {
    slug: 'giang-sinh',
    title: 'Giáng sinh',
    day: '24',
    month: 'THÁNG 12',
    subtitle: 'Nến thơm, khăn len & hộp quà ấm áp',
    meta: '124 gợi ý quà',
    isUpcoming: true,
    countdownLabel: 'Còn 19 ngày',
  },
  {
    slug: 'tet-nguyen-dan',
    title: 'Tết Nguyên Đán',
    day: '01',
    month: 'TẾT ÂM',
    subtitle: 'Trà thượng hạng, bánh mứt & giỏ quà biếu',
    meta: '210 gợi ý quà',
  },
  {
    slug: 'valentine',
    title: 'Lễ Tình nhân',
    day: '14',
    month: 'THÁNG 02',
    subtitle: 'Trang sức tinh tế, nước hoa & thiệp viết tay',
    meta: '96 gợi ý quà',
  },
  {
    slug: 'quoc-te-phu-nu',
    title: 'Quốc tế Phụ nữ',
    day: '08',
    month: 'THÁNG 03',
    subtitle: 'Hoa tươi, mỹ phẩm & phụ kiện thanh lịch',
    meta: '152 gợi ý quà',
  },
  {
    slug: 'phu-nu-viet-nam',
    title: 'Phụ nữ Việt Nam',
    day: '20',
    month: 'THÁNG 10',
    subtitle: 'Trà thảo mộc, yến sào & quà sức khỏe',
    meta: '138 gợi ý quà',
  },
  {
    slug: 'nha-giao-viet-nam',
    title: 'Nhà giáo Việt Nam',
    day: '20',
    month: 'THÁNG 11',
    subtitle: 'Bút ký, sổ khắc tên & trà tri ân',
    meta: '86 gợi ý quà',
  },
];

/**
 * Hiển thị khu vực khám phá quà theo dịp lễ (2 hàng × 3 cột trên desktop).
 *
 * @param props - Class tuỳ chỉnh bổ sung.
 * @returns Section Quà theo dịp lễ.
 */
export const HomeOccasionGifts = (props: { className?: string }) => (
  <section className={`flex flex-col gap-4 ${props.className ?? ''}`}>
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="flex flex-col gap-1">
        <h2 className="text-[22px] leading-7 font-bold text-gm-ink">Quà theo dịp lễ</h2>
        <p className="text-sm text-gm-ink-secondary">
          Chọn nhanh món quà hợp ý nghĩa cho từng dịp quan trọng trong năm
        </p>
      </div>

      <Link
        href="/products"
        className="inline-flex items-center gap-1.5 text-sm font-bold text-gm-primary-ink hover:underline"
      >
        <span>Xem tất cả dịp lễ</span>
        <ArrowRightIcon size={14} />
      </Link>
    </div>

    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
      {OCCASION_TILES.map((item) => (
        <OccasionCard
          key={item.slug}
          title={item.title}
          day={item.day}
          month={item.month}
          subtitle={item.subtitle}
          meta={item.meta}
          isUpcoming={item.isUpcoming}
          countdownLabel={item.countdownLabel}
          href={`/products?occasion=${encodeURIComponent(item.slug)}`}
        />
      ))}
    </div>
  </section>
);
