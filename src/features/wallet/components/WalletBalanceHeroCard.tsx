'use client';

import { useTranslations } from 'next-intl';
import { AppIcon, FeatureIcon } from '@/components/icons';
import { Button, CoinBadge } from '@/components/ui';
import { formatCoinAmount } from '@/features/billing/utils/billingHttp';
import type { WalletModalType } from '@/features/wallet/types/wallet.types';
import type { ConversionRateResponseDto } from '@/features/wallet/types/withdrawal.types';
import { applyConversionRounding } from '@/features/wallet/types/withdrawal.types';

/**
 * Renders the signature warm-gold Gift Coin balance hero card with available balance,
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
  const t = useTranslations('Wallet');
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
    <section className="relative overflow-hidden rounded-[32px] border border-[#F2B544]/55 bg-linear-to-br from-[#FBF0D9] via-[#FCEECC] to-[#F5D899] p-6 shadow-[0_10px_34px_rgba(242,181,68,0.2)] sm:p-8 lg:p-10">
      <div className="flex flex-col justify-between gap-7 lg:flex-row lg:items-center lg:gap-10">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2.5">
            <FeatureIcon name="coin" size={30} />
            <span className="text-xs font-extrabold tracking-wider text-[#1C1F26]/75 uppercase sm:text-sm">
              {t('available_balance_label')}
            </span>
          </div>

          <div className="mt-3.5 flex flex-wrap items-center gap-4">
            {props.isLoading ? (
              <div className="h-14 w-64 animate-pulse rounded-full bg-white/70" />
            ) : (
              <>
                <CoinBadge
                  amount={props.availableCoin}
                  size="lg"
                  className="border-[#1C1F26]/15 bg-white/90 px-5 py-2.5 text-3xl font-black shadow-xs sm:text-4xl"
                />
                {estimatedVndNumber === null ? (
                  props.isLoadingConversionRate && (
                    <div className="h-7 w-36 animate-pulse rounded-full bg-white/60" />
                  )
                ) : (
                  <span className="text-xl font-extrabold tracking-tight text-[#1C1F26]/85 sm:text-2xl">
                    {t('conversion_hint', { vnd: formatCoinAmount(estimatedVndNumber) })}
                  </span>
                )}
              </>
            )}
          </div>
        </div>

        <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2 lg:w-auto lg:min-w-[460px] xl:min-w-[520px]">
          <Button
            variant="primary"
            size="md"
            fullWidth
            className="h-12 px-5 text-[15px]"
            leftIcon={<FeatureIcon name="gift-card" size={22} />}
            onClick={props.onNavigateExchangeVoucher}
          >
            {t('action_redeem_voucher')}
          </Button>

          <Button
            variant="secondary"
            size="md"
            fullWidth
            className="h-12 px-5 text-[15px]"
            leftIcon={<AppIcon name="tag" size={18} className="text-[#0E7C6B]" />}
            onClick={props.onNavigateVoucherVault}
          >
            <span>{t('action_voucher_vault')}</span>
            {ownedVoucherCount > 0 && (
              <span className="ml-1.5 rounded-full bg-[#E2F1EE] px-2.5 py-0.5 text-xs font-extrabold text-[#0E7C6B]">
                {ownedVoucherCount}
              </span>
            )}
          </Button>

          <Button
            variant="secondary"
            size="md"
            fullWidth
            className="h-12 px-5 text-[15px]"
            leftIcon={<AppIcon name="bag" size={18} />}
            onClick={() => {
              props.onOpenModal('withdrawal');
            }}
          >
            {t('action_withdraw')}
          </Button>

          <Button
            variant="outline"
            size="md"
            fullWidth
            className="h-12 border-[#1C1F26]/25 bg-white/65 px-5 text-[15px] hover:bg-white"
            leftIcon={<AppIcon name="clock" size={18} />}
            onClick={() => {
              props.onOpenModal('ledger');
            }}
          >
            {t('action_open_ledger')}
          </Button>
        </div>
      </div>
    </section>
  );
};
