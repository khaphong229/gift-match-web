/**
 * Section 3 — Quy trình 3 bước & 3 thẻ quà gợi ý có ảnh sản phẩm thật (Figma 121:3043).
 */

import Link from 'next/link';
import { ArrowRightIcon } from '@/components/icons';
import { ScrollReveal } from './ScrollReveal';

type ProcessStep = {
  step: string;
  label: string;
};

type SampleGiftCard = {
  id: string;
  title: string;
  priceLabel: string;
  scoreLabel: string;
  reason: string;
  imageUrl: string;
  imageAlt: string;
  ctaLabel: string;
  featured: boolean;
};

const PROCESS_STEPS: readonly ProcessStep[] = [
  { step: '01', label: 'Chia sẻ về người nhận' },
  { step: '02', label: 'GiGi lọc & chấm điểm 2 tầng' },
  { step: '03', label: 'Chọn quà & gửi kèm lời chúc' },
];

const SAMPLE_GIFTS: readonly SampleGiftCard[] = [
  {
    id: 'soy-candle',
    title: 'Bộ Nến Thơm Sáp Đậu Nành Hương Gỗ Tuyết Tùng',
    priceLabel: '245.000đ',
    scoreLabel: '9.4 / 10',
    reason: 'Hương gỗ dịu nhẹ giúp thư giãn sau giờ làm, rất hợp người thích không gian ấm cúng.',
    imageUrl:
      'https://images.unsplash.com/photo-1603006905003-be475563bc59?auto=format&fit=crop&w=800&q=80',
    imageAlt: 'Bộ nến thơm sáp đậu nành hương gỗ tuyết tùng',
    ctaLabel: 'Xem chi tiết',
    featured: false,
  },
  {
    id: 'herbal-tea',
    title: 'Hộp Quà Trà Hoa Cúc & Mật Ong Rừng Cao Cấp',
    priceLabel: '325.000đ',
    scoreLabel: '9.8 / 10',
    reason:
      'Khớp sở thích trà thảo mộc của Mẹ và truyền tải trọn vẹn thông điệp chúc sức khỏe bền lâu.',
    imageUrl:
      'https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=800&q=80',
    imageAlt: 'Hộp quà trà hoa cúc và mật ong rừng cao cấp',
    ctaLabel: 'Xem chi tiết & Mua',
    featured: true,
  },
  {
    id: 'silk-scarf',
    title: 'Khăn Lụa Tơ Tằm Họa Tiết Hoa Sen Thủ Công',
    priceLabel: '420.000đ',
    scoreLabel: '9.2 / 10',
    reason:
      'Chất liệu lụa mềm mại, trang nhã và dễ phối trong các dịp lễ trang trọng cùng gia đình.',
    imageUrl:
      'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=800&q=80',
    imageAlt: 'Khăn lụa tơ tằm họa tiết hoa sen thủ công',
    ctaLabel: 'Xem chi tiết',
    featured: false,
  },
];

/**
 * Hiển thị khối Quy trình 3 bước và 3 thẻ gợi ý quà tặng mẫu với ảnh sản phẩm thật.
 *
 * @param props - Class tuỳ chỉnh bổ sung cho section.
 * @returns Section Quy trình 3 bước kèm lưới 3 thẻ quà nổi bật.
 */
export const HowItWorksShowcaseSection = (props: { className?: string }) => (
  <section
    id="quy-trinh"
    className={`scroll-mt-20 px-6 py-14 sm:px-12 lg:px-16 ${props.className ?? ''}`}
  >
    <div className="mx-auto flex max-w-[1220px] flex-col gap-7">
      <ScrollReveal variant="up">
        <header className="mx-auto flex max-w-[600px] flex-col items-center gap-2 text-center">
          <span className="text-xs font-bold tracking-wider text-gm-primary-ink uppercase">
            Quy trình 3 bước
          </span>
          <h2 className="text-2xl leading-tight font-bold text-balance text-gm-ink sm:text-[28px] sm:leading-9">
            Không còn đau đầu mỗi khi chọn quà
          </h2>
        </header>
      </ScrollReveal>

      {/* Thanh bước quy trình tĩnh có mũi tên nối giữa 3 bước */}
      <ScrollReveal variant="up" delayMs={70}>
        <ol
          aria-label="Quy trình chọn quà 3 bước"
          className="mx-auto flex flex-wrap items-center justify-center gap-x-3 gap-y-2.5"
        >
          {PROCESS_STEPS.map((item, idx) => (
            <li key={item.step} className="flex items-center gap-3">
              <div className="inline-flex items-center gap-2 rounded-full border border-gm-outline bg-white px-4 py-2 text-[13px] font-medium text-gm-ink">
                <span className="font-bold text-gm-primary-ink tabular-nums">{item.step}</span>
                <span>{item.label}</span>
              </div>
              {idx < PROCESS_STEPS.length - 1 && (
                <ArrowRightIcon
                  size={14}
                  className="hidden shrink-0 text-gm-ink-muted md:inline-block"
                />
              )}
            </li>
          ))}
        </ol>
      </ScrollReveal>

      {/* Lưới 3 thẻ quà gợi ý mẫu với ảnh sản phẩm thật */}
      <div className="grid grid-cols-1 items-stretch gap-6 pt-2 lg:grid-cols-3">
        {SAMPLE_GIFTS.map((gift, idx) => (
          <ScrollReveal key={gift.id} variant="scale" delayMs={idx * 100} className="flex flex-col">
            <div className="relative flex flex-1 flex-col pt-3.5">
              {gift.featured && (
                <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex justify-center">
                  <span className="rounded-full bg-gm-primary px-3.5 py-1 text-[11px] font-bold text-white shadow-xs">
                    GiGi khuyên chọn
                  </span>
                </div>
              )}

              <article
                className={`flex h-full flex-col gap-3.5 rounded-[20px] bg-white p-5 ${
                  gift.featured
                    ? 'border-2 border-gm-primary shadow-[0_8px_24px_rgba(239,107,91,0.12)]'
                    : 'border border-gm-outline'
                }`}
              >
                {/* Ảnh sản phẩm thật kèm điểm phù hợp */}
                <div className="relative h-44 w-full overflow-hidden rounded-2xl bg-gm-surface-muted">
                  {/* oxlint-disable-next-line next/no-img-element */}
                  <img
                    src={gift.imageUrl}
                    alt={gift.imageAlt}
                    loading="lazy"
                    decoding="async"
                    className="h-full w-full object-cover"
                  />
                  <span className="absolute top-3 right-3 rounded-full border border-gm-outline bg-gm-coin-soft px-2.5 py-1 text-xs font-bold text-gm-ink tabular-nums shadow-xs">
                    {gift.scoreLabel}
                  </span>
                </div>

                <div className="flex flex-1 flex-col gap-3">
                  <div className="flex flex-col gap-1">
                    <h3 className="line-clamp-2 text-[15px] leading-snug font-bold text-pretty text-gm-ink">
                      {gift.title}
                    </h3>
                    <p className="text-[17px] font-bold text-gm-primary-ink tabular-nums">
                      {gift.priceLabel}
                    </p>
                  </div>

                  {/* Hộp lý do gợi ý nền hồng mềm, bỏ viền đỏ lồng khung và ký tự trang trí */}
                  <div className="mt-auto rounded-xl bg-gm-primary-soft px-3.5 py-2.5">
                    <p className="text-[11px] font-bold text-gm-primary-ink">Vì sao phù hợp</p>
                    <p className="mt-0.5 text-xs/5 text-pretty text-gm-ink-secondary">
                      {gift.reason}
                    </p>
                  </div>
                </div>

                <Link
                  href="/dang-nhap"
                  className={`inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full px-4 text-xs font-bold no-underline transition-colors ${
                    gift.featured
                      ? 'bg-gm-primary text-white hover:bg-gm-primary-hover'
                      : 'border border-gm-outline bg-white text-gm-ink hover:border-gm-primary hover:text-gm-primary-ink'
                  }`}
                >
                  <span>{gift.ctaLabel}</span>
                  <ArrowRightIcon size={14} />
                </Link>
              </article>
            </div>
          </ScrollReveal>
        ))}
      </div>
    </div>
  </section>
);
