/**
 * Section 5 — Bảng giá gói thành viên GiftMatch (Figma 121:3178, khớp SVC-5 billingPlans).
 * Gói GiftMatch Plus ở giữa cao hơn và nổi bật rõ rệt so với 2 gói bên cạnh.
 */

import Link from 'next/link';
import { ArrowRightIcon, CheckIcon } from '@/components/icons';
import { ScrollReveal } from './ScrollReveal';

type PricingTier = {
  id: string;
  name: string;
  description: string;
  priceLabel: string;
  unitLabel: string;
  badge?: string;
  bonusPill?: string;
  featured: boolean;
  ctaLabel: string;
  ctaHref: string;
  features: readonly string[];
};

const PRICING_TIERS: readonly PricingTier[] = [
  {
    id: 'free',
    name: 'GiftMatch Miễn phí',
    description: 'Đủ dùng để lưu hồ sơ người thân và trải nghiệm gợi ý quà cơ bản.',
    priceLabel: '0đ',
    unitLabel: '/ mãi mãi',
    featured: false,
    ctaLabel: 'Bắt đầu miễn phí',
    ctaHref: '/dang-ky',
    features: [
      'Tối đa 5 hồ sơ người nhận',
      '1 lượt Vòng quay may mắn/ngày',
      'Tích Gift Coin đổi Voucher thật',
      'Nhắc lịch sự kiện cơ bản',
    ],
  },
  {
    id: 'plus',
    name: 'GiftMatch Plus',
    description: 'Mở rộng danh bạ người thương, tắt quảng cáo và nhận thêm xu mỗi chu kỳ.',
    priceLabel: '79.000đ',
    unitLabel: '/ tháng',
    badge: 'Phổ biến nhất',
    bonusPill: '+300 Xu / chu kỳ',
    featured: true,
    ctaLabel: 'Nâng cấp gói Plus',
    ctaHref: '/dang-nhap',
    features: [
      'Tối đa 30 hồ sơ người nhận',
      '3 lượt Vòng quay may mắn/ngày',
      'Tặng +300 Gift Coin mỗi chu kỳ',
      'Không quảng cáo · Gợi ý AI sâu',
    ],
  },
  {
    id: 'pro',
    name: 'GiftMatch Pro',
    description: 'Trọn bộ đặc quyền cho người tặng quà thường xuyên và chăm sóc đối tác.',
    priceLabel: '149.000đ',
    unitLabel: '/ tháng',
    featured: false,
    ctaLabel: 'Nâng cấp gói Pro',
    ctaHref: '/dang-nhap',
    features: [
      'Tối đa 100 hồ sơ người nhận',
      '5 lượt Vòng quay may mắn/ngày',
      'Tặng +800 Gift Coin mỗi chu kỳ',
      'Ưu tiên hỗ trợ thành viên VIP 24/7',
    ],
  },
];

/**
 * Hiển thị bảng giá 3 gói thành viên đồng bộ hợp đồng SVC-5 (FREE / PLUS / PRO),
 * với thẻ giữa GiftMatch Plus cao nổi bật, nền ánh hồng kem ấm và pill Phổ biến nhất.
 *
 * @param props - Class tuỳ chỉnh bổ sung cho section.
 * @returns Section Gói thành viên với gói Plus nổi bật giữa 3 cột.
 */
export const LandingPricingSection = (props: { className?: string }) => (
  <section
    id="bang-gia"
    className={`scroll-mt-20 px-6 py-14 sm:px-12 lg:px-16 ${props.className ?? ''}`}
  >
    <div className="mx-auto flex max-w-[1220px] flex-col gap-9">
      <ScrollReveal variant="up">
        <header className="mx-auto flex max-w-[640px] flex-col items-center gap-2 text-center">
          <span className="text-xs font-bold tracking-wider text-gm-primary-ink uppercase">
            Gói thành viên
          </span>
          <h2 className="text-2xl leading-tight font-bold text-balance text-gm-ink sm:text-[28px] sm:leading-9">
            Bắt đầu miễn phí, nâng cấp khi bạn cần thêm
          </h2>
          <p className="text-sm/6 text-pretty text-gm-ink-secondary">
            Thanh toán VietQR an toàn · Kích hoạt tự động ngay sau khi chuyển khoản.
          </p>
        </header>
      </ScrollReveal>

      <div className="mx-auto grid w-full max-w-lg grid-cols-1 gap-6 pt-2 lg:max-w-none lg:grid-cols-3 lg:items-center">
        {PRICING_TIERS.map((tier, idx) => (
          <ScrollReveal key={tier.id} variant="scale" delayMs={idx * 100}>
            <div className={tier.featured ? 'relative pt-3.5' : 'relative'}>
              {tier.badge && (
                <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex justify-center">
                  <span className="rounded-full bg-gm-primary px-4 py-1 text-xs font-bold text-white shadow-sm">
                    {tier.badge}
                  </span>
                </div>
              )}

              <article
                className={`flex flex-col justify-between ${
                  tier.featured
                    ? 'rounded-[24px] border-2 border-gm-primary bg-linear-to-b from-[#FFF1EB] via-white to-white px-7 py-9 shadow-[0_22px_50px_rgba(239,107,91,0.18)] sm:px-8 sm:py-10'
                    : 'rounded-[20px] border border-gm-outline bg-white p-6 sm:p-7'
                }`}
              >
                <div className="flex flex-col gap-4">
                  <div className="flex flex-col gap-1.5">
                    <h3
                      className={`font-bold text-gm-ink ${tier.featured ? 'text-xl' : 'text-lg'}`}
                    >
                      {tier.name}
                    </h3>
                    <p className="text-sm/6 text-pretty text-gm-ink-secondary">
                      {tier.description}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1.5">
                    <span
                      className={`leading-none font-extrabold whitespace-nowrap tabular-nums ${
                        tier.featured
                          ? 'text-[34px] text-gm-primary-ink'
                          : 'text-[28px] text-gm-ink'
                      }`}
                    >
                      {tier.priceLabel}
                    </span>
                    <span className="text-[13px] font-medium text-gm-ink-secondary">
                      {tier.unitLabel}
                    </span>
                    {tier.bonusPill && (
                      <span className="rounded-full border border-gm-border-gold bg-gm-coin-soft px-2.5 py-0.5 text-[11px] font-bold text-gm-coin-ink">
                        {tier.bonusPill}
                      </span>
                    )}
                  </div>

                  <ul
                    className={`flex flex-col border-t pt-4 ${
                      tier.featured ? 'gap-3 border-gm-primary/20' : 'gap-2.5 border-gm-outline'
                    }`}
                  >
                    {tier.features.map((feature) => (
                      <li
                        key={feature}
                        className="flex items-start gap-2.5 text-[13px] leading-5 text-gm-ink"
                      >
                        <CheckIcon
                          size={15}
                          className={`mt-0.5 shrink-0 ${
                            tier.featured ? 'text-gm-primary' : 'text-gm-ink-secondary'
                          }`}
                        />
                        <span>{feature}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href={tier.ctaHref}
                  className={`inline-flex w-full items-center justify-center gap-1.5 rounded-full px-5 text-sm font-bold no-underline transition-colors ${
                    tier.featured
                      ? 'mt-8 h-12 bg-gm-primary text-white shadow-[0_8px_20px_rgba(239,107,91,0.25)] hover:bg-gm-primary-hover'
                      : 'mt-6 h-11 border border-gm-outline bg-white text-gm-ink hover:border-gm-primary hover:text-gm-primary-ink'
                  }`}
                >
                  <span>{tier.ctaLabel}</span>
                  {tier.id !== 'free' && <ArrowRightIcon size={15} />}
                </Link>
              </article>
            </div>
          </ScrollReveal>
        ))}
      </div>
    </div>
  </section>
);
