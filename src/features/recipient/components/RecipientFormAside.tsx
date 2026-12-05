/**
 * RecipientFormAside — Cột phụ của form thêm người nhận: mẹo của GiGi và hạn mức hồ sơ theo gói.
 */

import { GigiMascot } from '@/components/icons';
import { useRecipientQuota } from '../hooks/useRecipientQuota';

/**
 * Cột phụ bên phải form thêm người nhận.
 *
 * @returns Thẻ mẹo và thẻ hạn mức gói.
 */
export const RecipientFormAside = () => {
  const quota = useRecipientQuota();

  return (
    <aside className="flex flex-col gap-4">
      <section className="flex flex-col items-center gap-3 rounded-[28px] bg-gm-primary-soft p-6 text-center">
        <GigiMascot variant="thinking" size={140} />
        <h2 className="text-base font-semibold text-gm-primary-ink">Mẹo của GiGi</h2>
        <p className="text-sm text-gm-ink-secondary">
          Thêm 3–5 sở thích và ít nhất 1 điều cần tránh để gợi ý chính xác hơn.
        </p>
      </section>

      {quota && (
        <section className="flex flex-col gap-2 rounded-3xl border border-gm-outline bg-white p-6">
          <h2 className="text-base font-semibold text-gm-ink">{`Gói ${quota.planLabel}`}</h2>
          <p className="text-sm text-gm-ink-muted">
            {`Đã dùng ${quota.used}/${quota.max} hồ sơ người nhận`}
          </p>
          <progress
            aria-label="Hồ sơ người nhận đã dùng"
            value={Math.min(quota.used, quota.max)}
            max={quota.max}
            className="h-2 w-full appearance-none overflow-hidden rounded-full bg-gm-surface-muted [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-gm-primary [&::-webkit-progress-bar]:bg-gm-surface-muted [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-gm-primary"
          />
        </section>
      )}
    </aside>
  );
};
