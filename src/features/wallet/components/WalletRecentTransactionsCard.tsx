'use client';

import { Button, Card } from '@/components/ui';
import { formatCoinAmount, formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import type { WalletRecentLedgerEntryDto } from '@/features/wallet/types/wallet.types';

const MAX_DISPLAYED_ENTRIES = 4;

/**
 * Maps a backend ledger `reasonCode` into a human-readable Vietnamese label without exposing raw debug codes.
 *
 * @param reasonCode - Raw reason code returned inside `GET /wallet`.
 * @param isCredit - Whether the transaction adds Gift Coins.
 * @returns Localized Vietnamese transaction label.
 */
const resolveRecentTransactionLabel = (reasonCode: string, isCredit: boolean): string => {
  const upper = reasonCode.toUpperCase();

  if (upper.includes('CHECKIN') || upper.includes('STREAK')) {
    return 'Thưởng điểm danh hằng ngày';
  }
  if (upper.includes('SPIN')) {
    return 'Vòng quay may mắn';
  }
  if (upper.includes('VOUCHER') || upper.includes('REDEEM')) {
    return 'Đổi voucher ưu đãi';
  }
  if (upper.includes('WITHDRAW') || upper.includes('PAYOUT')) {
    return 'Yêu cầu rút thưởng';
  }
  if (upper.includes('REFER') || upper.includes('INVITE')) {
    return 'Thưởng giới thiệu bạn bè';
  }
  if (upper.includes('SUBSCRIPTION') || upper.includes('PLAN') || upper.includes('TRIAL')) {
    return 'Xu thưởng gói thành viên';
  }
  if (upper.includes('VIDEO')) {
    return 'Thưởng xem video đối tác';
  }
  if (upper.includes('SWIPE')) {
    return 'Thưởng lướt khám phá quà';
  }

  return isCredit ? 'Cộng Gift Coin vào ví' : 'Sử dụng Gift Coin';
};

/**
 * Renders loading skeletons, empty state, or up to 4 recent transaction rows.
 *
 * @param props - Loading flag and sliced recent ledger entries.
 * @returns Body content for `WalletRecentTransactionsCard`.
 */
const RecentTransactionsBody = (props: {
  isLoading: boolean;
  entries: readonly WalletRecentLedgerEntryDto[];
}) => {
  if (props.isLoading && props.entries.length === 0) {
    return (
      <div className="flex flex-col gap-2">
        {[1, 2, 3].map((rowId) => (
          <div key={rowId} className="h-11 animate-pulse rounded-xl bg-gm-canvas" />
        ))}
      </div>
    );
  }

  if (props.entries.length === 0) {
    return (
      <p className="py-2 text-sm font-medium text-gm-ink-muted">Chưa có giao dịch xu gần đây.</p>
    );
  }

  return (
    <div className="divide-y divide-gm-outline/60">
      {props.entries.map((entry) => {
        const isCredit = entry.amount >= 0;
        const label = resolveRecentTransactionLabel(entry.reasonCode, isCredit);
        const signedText = isCredit
          ? `+${formatCoinAmount(entry.amount)} xu`
          : `${formatCoinAmount(entry.amount)} xu`;
        const amountClass = isCredit ? 'text-gm-success' : 'text-gm-primary-ink';

        return (
          <div
            key={String(entry.id)}
            className="flex items-center justify-between gap-3 py-2.5 first:pt-1 last:pb-0"
          >
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold text-gm-ink">{label}</p>
              <p className="text-xs font-medium text-gm-ink-muted tabular-nums">
                {formatDateTimeVi(entry.createdAt)}
              </p>
            </div>

            <span className={`shrink-0 text-sm font-bold tabular-nums ${amountClass}`}>
              {signedText}
            </span>
          </div>
        );
      })}
    </div>
  );
};

/**
 * Renders the compact recent transactions card in the left column of `/vi-xu` (Figma `11:2703`),
 * displaying up to 4 localized recent Gift Coin ledger entries with a link to the full ledger modal.
 *
 * @param props - Recent wallet ledger entries, loading flag, and full ledger modal trigger.
 * @returns Recent transactions summary card.
 */
export const WalletRecentTransactionsCard = (props: {
  ledgers: readonly WalletRecentLedgerEntryDto[];
  isLoading?: boolean;
  onOpenLedger: () => void;
}) => {
  const recentEntries = props.ledgers.slice(0, MAX_DISPLAYED_ENTRIES);

  return (
    <Card radius="lg" padding="md" className="flex flex-col gap-2.5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-gm-ink">Lịch sử giao dịch gần đây</h2>
        <Button variant="ghost" size="sm" onClick={props.onOpenLedger} className="h-auto px-2 py-1">
          Xem tất cả →
        </Button>
      </div>

      <RecentTransactionsBody isLoading={Boolean(props.isLoading)} entries={recentEntries} />
    </Card>
  );
};
