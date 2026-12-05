/**
 * Component HomeDailyQuests: Mục nhiệm vụ điểm danh tích xu và vòng quay may mắn.
 *
 * Khớp thiết kế 2 card tách biệt (`HomeDailyQuests`) trên Figma.
 */

'use client';

import Link from 'next/link';
import { AppIcon, ArrowRightIcon } from '@/components/icons';
import { Button, QuestCard } from '@/components/ui';

const STREAK_DOTS = [true, true, true, false, false, false, false];

/**
 * Hiển thị khu vực Nhiệm vụ hôm nay gồm 2 thẻ tách biệt: Điểm danh và Vòng quay may mắn.
 *
 * @param props - Class tuỳ chỉnh bổ sung.
 * @returns Khối section Nhiệm vụ hôm nay.
 */
export const HomeDailyQuests = (props: { className?: string }) => (
  <section className={`flex flex-col gap-3.5 ${props.className ?? ''}`}>
    <div className="flex items-center justify-between gap-3">
      <h2 className="text-[22px] leading-7 font-bold text-gm-ink">Nhiệm vụ hôm nay</h2>
      <Link
        href="/vi-xu"
        className="inline-flex items-center gap-1.5 text-sm font-bold text-gm-primary-ink hover:underline"
      >
        <span>Ví xu của bạn</span>
        <ArrowRightIcon size={14} />
      </Link>
    </div>

    <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
      <QuestCard
        icon={<AppIcon name="fire" size={20} />}
        title="Điểm danh mỗi ngày"
        description="Giữ chuỗi 7 ngày nhận rương quà 500 xu"
        rewardLabel="+50 Xu"
        footerLeft={
          <div className="flex items-center gap-2.5">
            <div className="flex items-center gap-1.5" aria-hidden="true">
              {STREAK_DOTS.map((done, index) => (
                <span
                  key={`streak-${index + 1}`}
                  className={`h-2 w-2 rounded-full ${
                    done ? 'bg-gm-primary' : 'border border-gm-outline bg-gm-surface-muted'
                  }`}
                />
              ))}
            </div>
            <span className="text-xs font-semibold text-gm-ink-secondary">Chuỗi 3/7 ngày</span>
          </div>
        }
        footerRight={
          <span className="inline-flex items-center rounded-full bg-gm-primary-soft px-3 py-1 text-[11px] leading-4 font-bold text-gm-primary-ink">
            ✓ Đã nhận hôm nay
          </span>
        }
      />

      <QuestCard
        icon={<AppIcon name="wheel" size={20} />}
        title="Vòng quay may mắn"
        description="Nhận voucher Shopee Mall lên tới 200.000đ hoặc xu thưởng"
        rewardLabel="1 lượt miễn phí"
        footerLeft={
          <span className="text-xs font-medium text-gm-ink-muted">
            Làm mới lượt miễn phí mỗi ngày
          </span>
        }
        footerRight={
          <Link href="/vi-xu?modal=lucky-spin">
            <Button variant="primary" size="sm" rightIcon={<ArrowRightIcon size={13} />}>
              Quay ngay
            </Button>
          </Link>
        }
      />
    </div>
  </section>
);
