/**
 * RecipientQuotaAlert — Cảnh báo đã dùng hết hạn mức hồ sơ người nhận, kèm nút nâng cấp gói.
 */

import { AppIcon } from '@/components/icons';
import { Button } from '@/components/ui';

/**
 * Khối cảnh báo hết hạn mức hồ sơ người nhận ở cuối form.
 *
 * @param props - Tên gói, số hồ sơ đã dùng, hạn mức và hàm mở trang nâng cấp.
 * @returns Khối cảnh báo màu vàng.
 */
export const RecipientQuotaAlert = (props: {
  planLabel: string;
  used: number;
  max: number;
  onUpgrade: () => void;
}) => (
  <div
    role="alert"
    className="flex flex-col gap-3 rounded-gm-card border border-gm-coin bg-gm-coin-soft px-4 py-3.5 sm:flex-row sm:items-center sm:gap-4"
  >
    <div className="flex min-w-0 flex-1 items-start gap-3">
      <AppIcon name="alert" size={20} className="mt-0.5 shrink-0 text-gm-coin-ink" />
      <div className="min-w-0">
        <p className="text-sm font-bold text-gm-ink">
          {`Đã dùng ${props.used}/${props.max} hồ sơ người nhận`}
        </p>
        <p className="text-xs text-gm-ink-secondary">
          {`Tài khoản gói ${props.planLabel} chỉ được tạo tối đa ${props.max} hồ sơ người nhận. Nâng cấp để thêm tiếp.`}
        </p>
      </div>
    </div>
    <Button variant="amber" size="sm" onClick={props.onUpgrade} className="self-start sm:self-auto">
      Nâng cấp
    </Button>
  </div>
);
