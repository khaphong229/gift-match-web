/**
 * RecipientPlanBanner — Băng nhắc hạn mức hồ sơ người nhận của gói Miễn phí, kèm nút nâng cấp.
 */

import Link from 'next/link';
import { AppIcon } from '@/components/icons';

/**
 * Băng hạn mức gói trên trang danh sách người nhận.
 *
 * @param props - Tên gói, số hồ sơ đã dùng và hạn mức.
 * @returns Băng thông báo hạn mức.
 */
export const RecipientPlanBanner = (props: { planLabel: string; used: number; max: number }) => (
  <section className="flex flex-col gap-4 rounded-3xl border border-[#F9E5AD] bg-gm-coin-soft px-5 py-4.5 sm:flex-row sm:items-center sm:px-6">
    <div className="flex min-w-0 flex-1 items-center gap-4">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-[14px] bg-[#F9E5AD] text-gm-coin-ink">
        <AppIcon name="crown" size={21} />
      </span>
      <div className="min-w-0">
        <p className="text-base font-semibold text-gm-ink">
          {`Gói ${props.planLabel} · đã dùng ${props.used}/${props.max} hồ sơ người nhận`}
        </p>
        <p className="text-sm text-gm-ink-secondary">
          Nâng cấp Premium để lưu không giới hạn người nhận.
        </p>
      </div>
    </div>
    <Link
      href="/goi-cao-cap"
      className="inline-flex h-11 shrink-0 items-center justify-center self-start rounded-full bg-gm-coin px-4.5 text-[15px] font-semibold text-gm-ink transition hover:brightness-95 active:scale-[0.98] sm:self-auto"
    >
      Nâng cấp
    </Link>
  </section>
);
