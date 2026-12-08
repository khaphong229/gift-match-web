/**
 * RecipientPlanBanner — Băng nhắc hạn mức hồ sơ người nhận của gói Miễn phí, kèm nút nâng cấp.
 */

import { AppIcon } from '@/components/icons';
import { Button } from '@/components/ui';

/**
 * Băng hạn mức gói trên trang danh sách người nhận.
 *
 * @param props - Tên gói, số hồ sơ đã dùng và hạn mức.
 * @returns Băng thông báo hạn mức.
 */
export const RecipientPlanBanner = (props: { planLabel: string; used: number; max: number }) => (
  <section className="flex flex-col gap-4 rounded-gm-card-lg border border-[#F9E5AD] bg-gm-coin-soft px-5 py-4 sm:flex-row sm:items-center sm:px-6">
    <div className="flex min-w-0 flex-1 items-center gap-4">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-[14px] bg-[#F9E5AD] text-gm-coin-ink">
        <AppIcon name="crown" size={21} />
      </span>
      <div className="min-w-0">
        <p className="text-base font-bold text-gm-ink">
          {`Gói ${props.planLabel} · đã dùng ${props.used}/${props.max} hồ sơ người nhận`}
        </p>
        <p className="text-sm text-gm-ink-secondary">
          {`Tài khoản thường giới hạn tối đa ${props.max} hồ sơ. Nâng cấp Premium để lưu không giới hạn người nhận.`}
        </p>
      </div>
    </div>
    <Button
      href="/goi-cao-cap"
      variant="amber"
      size="md"
      className="shrink-0 self-start sm:self-auto"
    >
      Nâng cấp
    </Button>
  </section>
);
