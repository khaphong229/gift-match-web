/**
 * Section 2 — 3 Trụ cột cốt lõi trên Landing Page (Figma 121:3013).
 */

import type { FeatureIconName } from '@/components/icons';
import { FeatureIcon } from '@/components/icons';
import { ScrollReveal } from './ScrollReveal';

type PillarItem = {
  id: string;
  title: string;
  description: string;
  icon: FeatureIconName;
  iconTileClass: string;
};

const PILLARS: readonly PillarItem[] = [
  {
    id: 'ai-matching',
    title: 'Gợi ý quà 2 tầng bằng GiGi AI',
    description:
      'Phân tích sở thích, dịp tặng, mối quan hệ và ngân sách để chấm điểm, giải thích rõ lý do từng món quà.',
    icon: 'ai-sparkle',
    iconTileClass: 'border-[#F5D0C8] bg-[#FFF0EC]',
  },
  {
    id: 'crm-reminder',
    title: 'Hồ sơ người nhận & Nhắc lịch Âm/Dương',
    description:
      'Lưu sở thích, kích cỡ, điều cần tránh; tự động nhắc trước 7, 3 và 1 ngày kèm sẵn 3–5 món quà gợi ý.',
    icon: 'calendar',
    iconTileClass: 'border-[#C9E5D4] bg-[#EEF8F2]',
  },
  {
    id: 'gift-coin',
    title: 'Tích Gift Coin đổi Voucher mua sắm',
    description:
      'Điểm danh hằng ngày, quay Vòng quay may mắn và hoàn thiện hồ sơ để tích lũy Gift Coin đổi voucher thật.',
    icon: 'coin-voucher',
    iconTileClass: 'border-[#F2DEC0] bg-[#FFF8E8]',
  },
];

/**
 * Hiển thị khối 3 trụ cột giá trị cốt lõi của GiftMatch.
 *
 * @param props - Class tuỳ chỉnh bổ sung cho section.
 * @returns Section Vì sao chọn GiftMatch với lưới 3 thẻ cao bằng nhau.
 */
export const WhyGiftMatchSection = (props: { className?: string }) => (
  <section
    id="tinh-nang"
    className={`scroll-mt-20 px-6 py-14 sm:px-12 lg:px-16 ${props.className ?? ''}`}
  >
    <div className="mx-auto flex max-w-[1220px] flex-col gap-8">
      <ScrollReveal variant="up">
        <header className="mx-auto flex max-w-[640px] flex-col items-center gap-2 text-center">
          <span className="text-xs font-bold tracking-wider text-gm-primary-ink uppercase">
            Vì sao chọn GiftMatch
          </span>
          <h2 className="text-2xl leading-tight font-bold text-balance text-gm-ink sm:text-[28px] sm:leading-9">
            Một nền tảng trọn vẹn cho mọi dịp tặng quà
          </h2>
          <p className="text-sm/6 text-pretty text-gm-ink-secondary">
            Từ lúc tìm ý tưởng, ghi nhớ ngày kỷ niệm đến khi tích lũy ưu đãi đổi voucher.
          </p>
        </header>
      </ScrollReveal>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {PILLARS.map((pillar, idx) => (
          <ScrollReveal key={pillar.id} variant="up" delayMs={idx * 90} className="h-full">
            <article className="group flex h-full flex-col gap-3 rounded-[20px] border border-gm-outline bg-white p-6">
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-[15px] border transition-transform duration-200 group-hover:scale-105 ${pillar.iconTileClass}`}
              >
                <FeatureIcon name={pillar.icon} size={34} />
              </div>
              <h3 className="text-base leading-snug font-bold text-pretty text-gm-ink">
                {pillar.title}
              </h3>
              <p className="text-sm/6 text-pretty text-gm-ink-secondary">{pillar.description}</p>
            </article>
          </ScrollReveal>
        ))}
      </div>
    </div>
  </section>
);
