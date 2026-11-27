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
    <section className="relative overflow-hidden rounded-[28px] border border-[#F2B544]/55 bg-linear-to-br from-[#FBF0D9] via-[#FCEECC] to-[#F5D899] p-6 shadow-[0_8px_30px_rgba(242,181,68,0.18)] sm:p-8">
      <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <FeatureIcon name="coin" size={24} />
            <span className="text-xs font-extrabold tracking-wider text-[#1C1F26]/75 uppercase">
              {t('available_balance_label')}
            </span>
          </div>

          <div className="mt-2.5 flex flex-wrap items-center gap-3">
            {props.isLoading ? (
              <div className="h-11 w-56 animate-pulse rounded-full bg-white/70" />
            ) : (
              <>
                <CoinBadge
                  amount={props.availableCoin}
                  size="lg"
                  className="border-[#1C1F26]/15 bg-white/85 px-4 py-2 text-2xl font-black shadow-xs"
                />
                {estimatedVndNumber === null ? (
                  props.isLoadingConversionRate && (
                    <div className="h-6 w-32 animate-pulse rounded-full bg-white/60" />
                  )
                ) : (
                  <span className="text-lg font-extrabold tracking-tight text-[#1C1F26]/85 sm:text-xl">
                    {t('conversion_hint', { vnd: formatCoinAmount(estimatedVndNumber) })}
                  </span>
                )}
              </>
            )}
          </div>
        </div>

        <div className="flex flex-col gap-2.5 lg:items-stretch">
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <Button
              variant="primary"
              size="md"
              leftIcon={<FeatureIcon name="gift-card" size={20} />}
              onClick={props.onNavigateExchangeVoucher}
            >
              {t('action_redeem_voucher')}
            </Button>

            <Button
              variant="secondary"
              size="md"
              leftIcon={<AppIcon name="tag" size={16} className="text-[#0E7C6B]" />}
              onClick={props.onNavigateVoucherVault}
            >
              <span>{t('action_voucher_vault')}</span>
              {ownedVoucherCount > 0 && (
                <span className="ml-1.5 rounded-full bg-[#E2F1EE] px-2 py-0.5 text-xs font-extrabold text-[#0E7C6B]">
                  {ownedVoucherCount}
                </span>
              )}
            </Button>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <Button
              variant="secondary"
              size="md"
              leftIcon={<AppIcon name="bag" size={16} />}
              onClick={() => {
                props.onOpenModal('withdrawal');
              }}
            >
              {t('action_withdraw')}
            </Button>

            <Button
              variant="outline"
              size="md"
              className="border-[#1C1F26]/25 bg-white/55 hover:bg-white"
              leftIcon={<AppIcon name="clock" size={16} />}
              onClick={() => {
                props.onOpenModal('ledger');
              }}
            >
              {t('action_open_ledger')}
            </Button>
          </div>
        </div>
      </div>
    </section>
  );
};
