import { SparkleIcon } from '@/components/icons';
import { Button, Card } from '@/components/ui';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';
import type { Recipient, RecipientGift } from '../types';
import { summarizeGiftedGifts } from '../utils/recipientGift';
import type { RecipientOccasion } from '../utils/recipientOccasion';
import { getGiftSuggestionHref } from '../utils/recipientOptions';

const SummaryRow = (props: { label: string; value: string }) => (
  <div className="flex items-center justify-between gap-3 text-[13px]">
    <span className="font-medium text-gm-ink-muted">{props.label}</span>
    <span className="font-bold text-gm-ink">{props.value}</span>
  </div>
);

/**
 * Cột phải trang chi tiết người nhận: dịp sắp tới, tổng quan theo tab và mẹo của GiGi.
 *
 * @param props - Người nhận, dịp sắp tới, tab đang mở và danh sách quà.
 * @returns Các thẻ thông tin bên phải.
 */
export const RecipientGiftSidebar = (props: {
  recipient: Recipient;
  occasion: RecipientOccasion | null;
  tab: 'history' | 'saved';
  savedGifts: RecipientGift[];
  giftedGifts: RecipientGift[];
}) => {
  const summary = summarizeGiftedGifts(props.giftedGifts);
  const savedTotal = props.savedGifts.reduce((sum, gift) => sum + gift.price, 0);
  const savedPrices = props.savedGifts.map((gift) => gift.price);

  return (
    <aside className="flex flex-col gap-4">
      {props.occasion && (
        <section className="flex flex-col gap-3.5 rounded-gm-card-lg border border-gm-coin bg-gm-coin-soft p-5">
          <span className="text-[11px] font-bold tracking-wide text-gm-coin-ink">DỊP SẮP TỚI</span>
          <div className="flex items-center gap-3">
            <div className="flex w-15 shrink-0 flex-col items-center rounded-2xl border border-gm-coin bg-gm-surface py-2">
              <span className="text-[22px] leading-7 font-extrabold text-gm-ink">
                {props.occasion.date.split('/')[0]}
              </span>
              <span className="text-[11px] font-semibold text-gm-ink-muted">
                {`TH ${Number(props.occasion.date.split('/')[1])}`}
              </span>
            </div>
            <div className="flex min-w-0 flex-col gap-0.5">
              <span className="text-[15px] font-bold text-gm-ink">{props.occasion.label}</span>
              <span className="text-xs font-medium text-gm-ink-secondary">
                {props.occasion.daysLeft === 0 ? 'Hôm nay' : `Còn ${props.occasion.daysLeft} ngày`}
              </span>
            </div>
          </div>
          <Button variant="primary" fullWidth href={getGiftSuggestionHref(props.recipient)}>
            Gợi ý quà cho dịp này →
          </Button>
        </section>
      )}

      <Card radius="lg" padding="md" className="flex flex-col gap-3">
        {props.tab === 'history' ? (
          <>
            <h3 className="text-[15px] font-bold text-gm-ink">Tổng quan tặng quà</h3>
            <SummaryRow label="Tổng đã chi" value={formatCurrencyVnd(summary.total)} />
            <SummaryRow label="Trung bình mỗi món" value={formatCurrencyVnd(summary.average)} />
            <SummaryRow label="Dịp tặng nhiều nhất" value={summary.topOccasion ?? '—'} />
          </>
        ) : (
          <>
            <h3 className="text-[15px] font-bold text-gm-ink">Ngân sách quà đã lưu</h3>
            <SummaryRow
              label={`Tổng ${props.savedGifts.length} món`}
              value={formatCurrencyVnd(savedTotal)}
            />
            <SummaryRow
              label="Rẻ nhất"
              value={savedPrices.length > 0 ? formatCurrencyVnd(Math.min(...savedPrices)) : '—'}
            />
            <SummaryRow
              label="Đắt nhất"
              value={savedPrices.length > 0 ? formatCurrencyVnd(Math.max(...savedPrices)) : '—'}
            />
            {props.recipient.budgetMin !== undefined && props.recipient.budgetMax !== undefined && (
              <SummaryRow
                label="Ngân sách"
                value={`${formatCurrencyVnd(props.recipient.budgetMin)} – ${formatCurrencyVnd(props.recipient.budgetMax)}`}
              />
            )}
          </>
        )}
      </Card>

      <section className="flex gap-3 rounded-gm-card bg-gm-primary-soft p-4">
        <SparkleIcon size={16} className="mt-0.5 shrink-0 text-gm-primary" />
        <div className="flex flex-col gap-1">
          <span className="text-sm font-bold text-gm-primary-ink">Mẹo của GiGi</span>
          <p className="text-[13px] leading-[19px] text-gm-ink-secondary">
            {props.tab === 'history'
              ? `GiGi sẽ không gợi ý lại các món ${props.recipient.name} đã nhận. Muốn tặng lại, bấm “Lưu để tặng lại” ngay trong lịch sử.`
              : 'Sau khi tặng, bấm “Đánh dấu đã tặng” — món quà chuyển sang Lịch sử đã tặng để GiGi không gợi ý trùng lần sau.'}
          </p>
        </div>
      </section>
    </aside>
  );
};
