'use client';

import { Button, Card } from '@/components/ui';
import { formatCoinAmount } from '@/features/billing/utils/billingHttp';
import type { WalletModalType } from '@/features/wallet/types/wallet.types';
import type { ConversionRateResponseDto } from '@/features/wallet/types/withdrawal.types';
import { applyConversionRounding } from '@/features/wallet/types/withdrawal.types';

/**
 * Calculates the rounded VND equivalent for an available coin balance when a valid rate exists.
 *
 * @param availableCoin - Current available Gift Coin balance.
 * @param conversionRate - Active coin-to-VND conversion rate or `null`.
 * @returns Rounded VND amount or `null` when rate is unavailable/invalid.
 */
const resolveEstimatedVnd = (
  availableCoin: number,
  conversionRate: ConversionRateResponseDto | null,
): number | null => {
  if (
    conversionRate === null ||
    !Number.isFinite(conversionRate.coinUnit) ||
    conversionRate.coinUnit <= 0 ||
    !Number.isFinite(conversionRate.vndUnit) ||
    conversionRate.vndUnit <= 0
  ) {
    return null;
  }

  return applyConversionRounding(
    (Math.max(0, availableCoin) * conversionRate.vndUnit) / conversionRate.coinUnit,
    conversionRate.roundingMode,
  );
};

/**
 * Renders the warm-gold Gift Coin balance hero card matching Figma `11:2703`,
 * displaying current balance, VND estimate, primary `/doi-voucher` CTA, and secondary vault/withdrawal actions.
 *
 * @param props - Available coin balance, active conversion rate, loading flags, owned voucher count, and modal trigger.
 * @returns Hero balance card element for `/vi-xu`.
 */
export const WalletBalanceHeroCard = (props: {
  availableCoin: number;
  isLoading: boolean;
  conversionRate?: ConversionRateResponseDto | null;
  isLoadingConversionRate?: boolean;
  ownedVoucherCount?: number;
  onOpenModal: (slug: WalletModalType) => void;
}) => {
  const estimatedVndNumber = resolveEstimatedVnd(props.availableCoin, props.conversionRate ?? null);
  const ownedCount = props.ownedVoucherCount ?? 0;
  const vaultLabel = ownedCount > 0 ? `Kho voucher (${ownedCount})` : 'Kho voucher';

  return (
    <Card as="section" radius="lg" padding="lg" className="border-gm-outline bg-gm-coin-soft">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold text-gm-coin-ink">Số dư hiện tại</p>

          {props.isLoading ? (
            <div className="mt-2 h-9 w-44 animate-pulse rounded-full bg-gm-surface/75" />
          ) : (
            <p className="mt-1 text-[28px] leading-9 font-extrabold text-gm-ink tabular-nums">
              {`${formatCoinAmount(props.availableCoin)} xu`}
            </p>
          )}

          {!props.isLoading && estimatedVndNumber !== null && (
            <p className="mt-1 text-xs font-semibold text-gm-coin-ink/90 tabular-nums">
              {`≈ ${formatCoinAmount(estimatedVndNumber)} VND`}
            </p>
          )}

          {!props.isLoading && estimatedVndNumber === null && props.isLoadingConversionRate && (
            <div className="mt-1.5 h-4 w-28 animate-pulse rounded-full bg-gm-surface/65" />
          )}
        </div>

        <div className="flex flex-col items-stretch gap-2 sm:items-end">
          <Button href="/doi-voucher" variant="primary" size="md">
            Đổi voucher →
          </Button>

          <div className="flex flex-wrap items-center gap-2">
            <Button href="/doi-voucher?tab=vault" variant="secondary" size="sm">
              {vaultLabel}
            </Button>

            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                props.onOpenModal('withdrawal');
              }}
            >
              Rút tiền
            </Button>
          </div>
        </div>
      </div>
    </Card>
  );
};
