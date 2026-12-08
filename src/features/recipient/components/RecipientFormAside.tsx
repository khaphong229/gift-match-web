/**
 * RecipientFormAside — Cột phụ của form thêm người nhận: mẹo của GiGi và hạn mức hồ sơ theo gói.
 */

import { GigiMascot } from '@/components/icons';
import { Badge, Button, Card } from '@/components/ui';
import { useRecipientQuota } from '../hooks/useRecipientQuota';

/**
 * Cột phụ bên phải form thêm người nhận.
 *
 * @param props - Hàm mở trang nâng cấp gói.
 * @returns Thẻ mẹo và thẻ hạn mức gói.
 */
export const RecipientFormAside = (props: { onUpgrade: () => void }) => {
  const quota = useRecipientQuota();

  return (
    <aside className="flex flex-col gap-4">
      <section className="flex flex-col items-center gap-3 rounded-gm-card-lg bg-gm-primary-soft p-6 text-center">
        <GigiMascot variant="thinking" size={140} />
        <h2 className="text-base font-bold text-gm-primary-ink">Mẹo của GiGi</h2>
        <p className="text-sm text-gm-ink-secondary">
          Thêm 3–5 sở thích và ít nhất 1 điều cần tránh để gợi ý chính xác hơn.
        </p>
      </section>

      {quota && (
        <Card as="section" padding="lg" radius="lg" className="flex flex-col gap-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-base font-bold text-gm-ink">{`Gói ${quota.planLabel}`}</h2>
            <Badge variant="warning">{`${quota.used}/${quota.max} hồ sơ`}</Badge>
          </div>
          <p className="text-sm text-gm-ink-muted">
            {`Đã dùng ${quota.used}/${quota.max} hồ sơ người nhận`}
          </p>
          <progress
            aria-label="Hồ sơ người nhận đã dùng"
            value={Math.min(quota.used, quota.max)}
            max={quota.max}
            className="h-2 w-full appearance-none overflow-hidden rounded-full bg-gm-surface-muted [&::-moz-progress-bar]:rounded-full [&::-moz-progress-bar]:bg-gm-primary [&::-webkit-progress-bar]:bg-gm-surface-muted [&::-webkit-progress-value]:rounded-full [&::-webkit-progress-value]:bg-gm-primary"
          />
          {quota.isFree && (
            <>
              <p className="text-xs text-gm-ink-muted">
                {`Tài khoản thường tối đa ${quota.max} hồ sơ. Nâng cấp Premium để lưu không giới hạn.`}
              </p>
              <Button variant="amber" size="md" fullWidth onClick={props.onUpgrade}>
                Nâng cấp Premium
              </Button>
            </>
          )}
        </Card>
      )}
    </aside>
  );
};
