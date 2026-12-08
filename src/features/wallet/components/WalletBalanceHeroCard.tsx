'use client';

import { AppIcon } from '@/components/icons';
import { Badge, Button, Card, CoinBadge } from '@/components/ui';
import { formatCoinAmount } from '@/features/billing/utils/billingHttp';
import type { WalletModalType } from '@/features/wallet/types/wallet.types';
import type { ConversionRateResponseDto } from '@/features/wallet/types/withdrawal.types';
import { applyConversionRounding } from '@/features/wallet/types/withdrawal.types';

/**
 * Renders the warm-gold Gift Coin balance hero card with available balance,
 * server-driven VND equivalent from `GET /wallet/conversion-rate`, and modal triggers for
 * voucher exchange, voucher vault, withdrawal, and ledger history on `/vi-xu`.
 *
 * @param props - Available coin balance, active conversion rate, loading flags, owned voucher count, and action handlers.
 * @returns Hero balance card element for `/vi-xu`.
 */
export const WalletBalanceHeroCard = (props: {
  availableCoin: number;
  isLoading: boolean;
  conversionRate?: ConversionRateResponseDto | null;
  isLoadingConversionRate?: boolean;
  ownedVoucherCount?: number;
  onNavigateExchangeVoucher: () => void;
  onNavigateVoucherVault: () => void;
  onOpenModal: (slug: WalletModalType) => void;
}) => {
  const conversionRate = props.conversionRate ?? null;
  const hasValidRate =
    conversionRate !== null &&
    Number.isFinite(conversionRate.coinUnit) &&
    conversionRate.coinUnit > 0 &&
    Number.isFinite(conversionRate.vndUnit) &&
    conversionRate.vndUnit > 0;
  const estimatedVndNumber = hasValidRate
    ? applyConversionRounding(
        (Math.max(0, props.availableCoin) * conversionRate.vndUnit) / conversionRate.coinUnit,
        conversionRate.roundingMode,
      )
    : null;
  const ownedVoucherCount = props.ownedVoucherCount ?? 0;

  return (
    <Card
      as="section"
      radius="lg"
      padding="lg"
      className="relative overflow-hidden border-gm-border-gold bg-gm-coin-soft"
    >
      <div className="flex flex-col justify-between gap-7 lg:flex-row lg:items-center lg:gap-10">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-gm-surface/80 text-gm-coin-ink">
              <AppIcon name="coin" size={18} />
            </span>
            <span className="text-sm font-semibold text-gm-coin-ink">Số dư khả dụng</span>
          </div>

          <div className="mt-3.5 flex flex-wrap items-center gap-4">
            {props.isLoading ? (
              <div className="h-14 w-64 animate-pulse rounded-full bg-gm-surface/70" />
            ) : (
              <>
                <CoinBadge
                  amount={props.availableCoin}
                  size="lg"
                  className="border-gm-border-gold bg-gm-surface/90 px-5 py-2.5 text-3xl font-bold sm:text-4xl"
                />
                {estimatedVndNumber === null ? (
                  props.isLoadingConversionRate && (
                    <div className="h-7 w-36 animate-pulse rounded-full bg-gm-surface/60" />
                  )
                ) : (
                  <span className="text-xl font-semibold tracking-tight text-gm-ink/85 tabular-nums sm:text-2xl">
                    {`= ${formatCoinAmount(estimatedVndNumber)} VND`}
                  </span>
                )}
              </>
            )}
          </div>
        </div>

        <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2 lg:w-auto lg:min-w-110 xl:min-w-120">
          <Button
            variant="secondary"
            size="md"
            fullWidth
            leftIcon={<AppIcon name="tag" size={18} className="text-gm-primary" />}
            onClick={props.onNavigateExchangeVoucher}
          >
            Đổi voucher bằng xu
          </Button>

          <Button
            variant="secondary"
            size="md"
            fullWidth
            leftIcon={<AppIcon name="tag" size={18} className="text-gm-primary" />}
            onClick={props.onNavigateVoucherVault}
          >
            <span>Kho voucher</span>
            {ownedVoucherCount > 0 && (
              <Badge variant="primary" className="ml-1.5">
                {ownedVoucherCount}
              </Badge>
            )}
          </Button>

          <Button
            variant="secondary"
            size="md"
            fullWidth
            leftIcon={<AppIcon name="bag" size={18} className="text-gm-primary" />}
            onClick={() => {
              props.onOpenModal('withdrawal');
            }}
          >
            Rút tiền
          </Button>

          <Button
            variant="outline"
            size="md"
            fullWidth
            className="border-gm-border-gold bg-gm-surface/70 hover:bg-gm-surface"
            leftIcon={<AppIcon name="clock" size={18} className="text-gm-primary" />}
            onClick={() => {
              props.onOpenModal('ledger');
            }}
          >
            Lịch sử nhận xu
          </Button>
        </div>
      </div>
    </Card>
  );
};
