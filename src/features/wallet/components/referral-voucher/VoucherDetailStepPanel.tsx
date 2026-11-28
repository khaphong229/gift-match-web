'use client';

/**
 * Các màn hình bước con hiển thị ngay bên trong `VoucherExchangeModal` (kèm nút `onBack` trên header):
 * 1. `CatalogRedeemStepPanel`: Xem chi tiết điều kiện, đối chiếu số dư và xác nhận đổi xu (`POST /vouchers/:id/redeem`).
 * 2. `OwnedVoucherDetailStepPanel`: Xem voucher đã sở hữu (mặc định `maskedCode`) và bấm "Hiện mã thật"
 *    (`GET /vouchers/:voucherId?userVoucherId=<id>&revealCode=true`).
 */

import { useTranslations } from 'next-intl';
import { useEffect, useRef, useState } from 'react';
import { AppIcon, FeatureIcon } from '@/components/icons';
import { Badge, Button, CoinBadge, InlineAlert, Toast } from '@/components/ui';
import { formatCoinAmount, formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import type {
  OwnedVoucherStatus,
  PublicVoucherItemDto,
  RedeemVoucherResponseDto,
  UserOwnedVoucherItemDto,
  VoucherErrorCode,
} from '@/features/wallet/types/referralVoucher.types';
import { isRewardWonVoucher } from '@/features/wallet/utils/voucherFormatters';

/**
 * Maps an `OwnedVoucherStatus` to a UI Kit `Badge` variant.
 *
 * @param status - Owned voucher lifecycle status.
 * @returns Matching `Badge` variant.
 */
export const resolveOwnedVoucherBadgeVariant = (status: OwnedVoucherStatus) => {
  if (status === 'ISSUED') {
    return 'success';
  }
  if (status === 'REDEEMED') {
    return 'primary';
  }
  if (status === 'EXPIRED' || status === 'REVOKED') {
    return 'error';
  }
  return 'neutral';
};

/**
 * Copies a promo code string to the clipboard safely.
 *
 * @param code - Promo code string to copy.
 * @returns `true` when clipboard write succeeds, otherwise `false`.
 */
const copyPromoCodeSafely = async (code: string): Promise<boolean> => {
  if (typeof navigator === 'undefined' || !navigator.clipboard) {
    return false;
  }
  try {
    await navigator.clipboard.writeText(code);
    return true;
  } catch {
    return false;
  }
};

/**
 * Renders the secure voucher promo code box that displays `maskedCode` by default
 * and only triggers `onRevealCode` when the user clicks "Hiện mã thật".
 *
 * @param props - Owned voucher item, reveal loading/error states, and reveal callback.
 * @returns Masked/unmasked promo code box with reveal and copy actions.
 */
const OwnedCodeSecurityBox = (props: {
  voucherId: string;
  userVoucherId: string;
  maskedCode: string;
  code: string | null;
  codeRevealed: boolean;
  isRevealing: boolean;
  revealError: string | null;
  onRevealCode: (params: { voucherId: string; userVoucherId: string }) => void;
  onDismissError?: () => void;
}) => {
  const t = useTranslations('Wallet');
  const [copiedCode, setCopiedCode] = useState(false);
  const copyTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    },
    [],
  );

  const isUnmasked = props.codeRevealed && Boolean(props.code);
  const displayedCode = isUnmasked && props.code ? props.code : props.maskedCode;

  const handleCopyCode = async () => {
    if (!props.code) {
      return;
    }
    const ok = await copyPromoCodeSafely(props.code);
    if (!ok) {
      return;
    }
    setCopiedCode(true);
    if (copyTimerRef.current) {
      clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = setTimeout(() => {
      setCopiedCode(false);
    }, 2200);
  };

  return (
    <div className="rounded-2xl border-[1.5px] border-dashed border-[#DAD6CE] bg-[#F7F5F0] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-bold tracking-wider text-[#5B6170] uppercase">
            {t('vou_code_box_label')}
          </p>
          <p className="mt-1.5 font-mono text-lg font-extrabold tracking-widest text-[#1C1F26] sm:text-xl">
            {displayedCode}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isUnmasked ? (
            <Button
              variant="primary"
              size="sm"
              leftIcon={<AppIcon name={copiedCode ? 'check' : 'copy'} size={15} />}
              onClick={() => {
                void handleCopyCode();
              }}
            >
              {copiedCode ? t('vou_code_copied_btn') : t('vou_copy_code_btn')}
            </Button>
          ) : (
            <Button
              variant="secondary"
              size="sm"
              isLoading={props.isRevealing}
              loadingText={t('vou_revealing_loading')}
              leftIcon={<AppIcon name="eye" size={16} />}
              onClick={() => {
                props.onRevealCode({
                  voucherId: props.voucherId,
                  userVoucherId: props.userVoucherId,
                });
              }}
            >
              {t('vou_reveal_code_btn')}
            </Button>
          )}
        </div>
      </div>

      {!isUnmasked && (
        <p className="mt-2.5 text-xs font-medium text-[#5B6170]">{t('vou_masked_security_hint')}</p>
      )}

      <Toast
        isOpen={Boolean(props.revealError)}
        variant="error"
        title={t('vou_reveal_err_title')}
        message={props.revealError ?? ''}
        onClose={props.onDismissError}
      />
    </div>
  );
};

/**
 * Renders shared benefit, conditions, and validity metadata blocks for a voucher.
 *
 * @param props - Benefit text, conditions text, and optional validity date strings.
 * @returns Structured metadata grid.
 */
const VoucherTermsMetadata = (props: {
  benefit: string | null;
  conditions: string | null;
  validFrom: string | null;
  validUntil: string | null;
}) => {
  const t = useTranslations('Wallet');

  const resolveValidityText = (): string => {
    if (!props.validUntil) {
      return t('vou_no_expiry');
    }
    if (props.validFrom) {
      return `${formatDateTimeVi(props.validFrom)} → ${formatDateTimeVi(props.validUntil)}`;
    }
    return t('vou_valid_until', { date: formatDateTimeVi(props.validUntil) });
  };

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {props.benefit && (
        <div className="rounded-2xl border border-[#DAD6CE] bg-white p-4">
          <p className="text-xs font-bold text-[#5B6170]">{t('vou_benefit_label')}</p>
          <p className="mt-1 text-sm font-semibold text-[#1C1F26]">{props.benefit}</p>
        </div>
      )}

      <div className="rounded-2xl border border-[#DAD6CE] bg-white p-4">
        <p className="text-xs font-bold text-[#5B6170]">{t('vou_validity_label')}</p>
        <p className="mt-1 text-sm font-semibold text-[#1C1F26]">{resolveValidityText()}</p>
      </div>

      <div className="rounded-2xl border border-[#DAD6CE] bg-white p-4 sm:col-span-2">
        <p className="text-xs font-bold text-[#5B6170]">{t('vou_conditions_label')}</p>
        <p className="mt-1 text-sm leading-relaxed font-medium text-[#5B6170]">
          {props.conditions ?? t('vou_conditions_default')}
        </p>
      </div>
    </div>
  );
};

/**
 * Renders pre-redemption eligibility warning alert (out of stock, quota exceeded, or insufficient coins).
 *
 * @param props - Eligibility flags and coin deficit amount.
 * @returns Warning `InlineAlert` or `null` when eligible.
 */
const CatalogPrecheckAlert = (props: {
  outOfStock: boolean;
  quotaExceeded: boolean;
  insufficientCoins: boolean;
  missingCoins: number;
}) => {
  const t = useTranslations('Wallet');

  if (props.outOfStock) {
    return <InlineAlert variant="warning" message={t('vou_err_out_of_stock')} />;
  }
  if (props.quotaExceeded) {
    return <InlineAlert variant="warning" message={t('vou_err_quota_exceeded')} />;
  }
  if (props.insufficientCoins) {
    return (
      <InlineAlert
        variant="warning"
        message={t('vou_insufficient_hint', {
          missing: formatCoinAmount(props.missingCoins),
        })}
      />
    );
  }
  return null;
};

/**
 * Renders the cost/balance breakdown and confirm button prior to redeeming a catalog voucher.
 *
 * @param props - Catalog voucher, available coins, error/loading states, and confirm callback.
 * @returns Pre-confirmation section JSX.
 */
const CatalogPreConfirmSection = (props: {
  voucher: PublicVoucherItemDto;
  availableCoin: number;
  isRedeeming: boolean;
  redeemErrorCode: VoucherErrorCode | null;
  redeemErrorMessage: string | null;
  onConfirmRedeem: () => void;
  onDismissError: () => void;
}) => {
  const t = useTranslations('Wallet');
  const { voucher } = props;

  const outOfStock = !voucher.inStock || voucher.availableQuantity <= 0;
  const quotaExceeded =
    typeof voucher.remainingQuotaForMe === 'number' && voucher.remainingQuotaForMe <= 0;
  const insufficientCoins = props.availableCoin < voucher.costCoin;
  const canSubmitRedeem =
    !outOfStock && !quotaExceeded && !insufficientCoins && voucher.isRedeemable;

  const resolveRedeemErrorText = (): string | null => {
    if (!props.redeemErrorCode && !props.redeemErrorMessage) {
      return null;
    }
    const errorMap: Partial<Record<VoucherErrorCode, string>> = {
      INSUFFICIENT_COIN_BALANCE: t('vou_err_insufficient_balance'),
      VOUCHER_NOT_ACTIVE: t('vou_err_not_active'),
      VOUCHER_EXPIRED: t('vou_err_expired'),
      VOUCHER_OUT_OF_STOCK: t('vou_err_out_of_stock'),
      VOUCHER_USER_QUOTA_EXCEEDED: t('vou_err_quota_exceeded'),
    };
    if (props.redeemErrorCode && errorMap[props.redeemErrorCode]) {
      return errorMap[props.redeemErrorCode] ?? null;
    }
    return props.redeemErrorMessage ?? t('vou_err_generic');
  };

  const domainErrorText = resolveRedeemErrorText();

  return (
    <>
      <Toast
        isOpen={Boolean(domainErrorText)}
        variant="error"
        title={t('vou_redeem_err_title')}
        message={domainErrorText ?? ''}
        onClose={props.onDismissError}
      />

      <div className="rounded-2xl border border-[#E2DED6] bg-white p-4 sm:p-5">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <p className="text-xs font-semibold text-[#5B6170]">{t('vou_confirm_cost_label')}</p>
            <div className="mt-1">
              <CoinBadge amount={voucher.costCoin} size="sm" />
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-[#5B6170]">{t('vou_confirm_balance_label')}</p>
            <div className="mt-1">
              <CoinBadge amount={props.availableCoin} size="sm" />
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-[#5B6170]">{t('vou_confirm_after_label')}</p>
            <p className="mt-1.5 text-sm font-extrabold text-[#1C1F26]">
              {insufficientCoins
                ? '—'
                : `${formatCoinAmount(Math.max(0, props.availableCoin - voucher.costCoin))} Xu`}
            </p>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#EFECE6] pt-3 text-xs font-semibold text-[#5B6170]">
          <span>{t('vou_max_per_user_label', { max: voucher.maxPerUser })}</span>
          {typeof voucher.remainingQuotaForMe === 'number' && (
            <span>
              {t('vou_quota_left', {
                remaining: voucher.remainingQuotaForMe,
                max: voucher.maxPerUser,
              })}
            </span>
          )}
        </div>
      </div>

      {!domainErrorText && (
        <CatalogPrecheckAlert
          outOfStock={outOfStock}
          quotaExceeded={quotaExceeded}
          insufficientCoins={insufficientCoins}
          missingCoins={Math.max(0, voucher.costCoin - props.availableCoin)}
        />
      )}

      <div className="flex justify-end">
        <Button
          variant="primary"
          size="lg"
          isLoading={props.isRedeeming}
          loadingText={t('vou_redeeming_loading')}
          disabled={!canSubmitRedeem}
          leftIcon={<AppIcon name="gift" size={18} />}
          onClick={props.onConfirmRedeem}
        >
          {t('vou_confirm_redeem_btn', { coins: formatCoinAmount(voucher.costCoin) })}
        </Button>
      </div>
    </>
  );
};

/**
 * Renders the inline Catalog Voucher Detail & Coin Redemption confirmation step.
 *
 * @param props - Selected catalog voucher, current coin balance, redeem/reveal state, and handlers.
 * @returns Inline catalog detail and confirmation panel inside `VoucherExchangeModal`.
 */
export const CatalogRedeemStepPanel = (props: {
  voucher: PublicVoucherItemDto;
  availableCoin: number;
  isRedeeming: boolean;
  redeemErrorCode: VoucherErrorCode | null;
  redeemErrorMessage: string | null;
  lastRedeemedVoucher: RedeemVoucherResponseDto | null;
  revealingUserVoucherId: string | null;
  revealError: string | null;
  onConfirmRedeem: () => void;
  onRevealCode: (params: { voucherId: string; userVoucherId: string }) => void;
  onOpenMyVoucherBag: () => void;
  onDismissError: () => void;
}) => {
  const t = useTranslations('Wallet');
  const { voucher } = props;
  const [dismissedRedeemedId, setDismissedRedeemedId] = useState<string | null>(null);

  const defaultPartner =
    voucher.sourceType === 'INTERNAL' ? t('vou_partner_giftmatch') : t('vou_source_partner');
  const partnerLabel = voucher.partnerName ?? defaultPartner;
  const outOfStock = !voucher.inStock || voucher.availableQuantity <= 0;

  return (
    <div className="flex flex-col gap-5">
      <div className="rounded-[24px] border border-[#DAD6CE] bg-[#F7F5F0] p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl bg-[#FBF0D9]">
              <FeatureIcon name="gift-card" size={32} />
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="tag" icon={<AppIcon name="tag" size={12} />}>
                  {partnerLabel}
                </Badge>
                <Badge variant={outOfStock ? 'error' : 'success'}>
                  {outOfStock
                    ? t('vou_out_of_stock_badge')
                    : t('vou_stock_left', { count: voucher.availableQuantity })}
                </Badge>
              </div>

              <h3 className="mt-2 text-xl font-extrabold tracking-tight text-[#1C1F26]">
                {voucher.title}
              </h3>
              {voucher.description && (
                <p className="mt-1 text-sm font-medium text-[#5B6170]">{voucher.description}</p>
              )}
            </div>
          </div>

          <CoinBadge amount={voucher.costCoin} size="lg" />
        </div>
      </div>

      {props.lastRedeemedVoucher ? (
        <div className="flex flex-col gap-4">
          <Toast
            isOpen={dismissedRedeemedId !== props.lastRedeemedVoucher.userVoucherId}
            variant="success"
            title={t('vou_redeem_success_title')}
            message={t('vou_redeem_success_desc', {
              balance: formatCoinAmount(props.lastRedeemedVoucher.walletBalance.availableCoin),
            })}
            onClose={() => {
              if (props.lastRedeemedVoucher) {
                setDismissedRedeemedId(props.lastRedeemedVoucher.userVoucherId);
              }
            }}
          />

          <OwnedCodeSecurityBox
            voucherId={props.lastRedeemedVoucher.voucherId}
            userVoucherId={props.lastRedeemedVoucher.userVoucherId}
            maskedCode={props.lastRedeemedVoucher.maskedCode}
            code={props.lastRedeemedVoucher.code}
            codeRevealed={props.lastRedeemedVoucher.codeRevealed}
            isRevealing={props.revealingUserVoucherId === props.lastRedeemedVoucher.userVoucherId}
            revealError={props.revealError}
            onRevealCode={props.onRevealCode}
            onDismissError={props.onDismissError}
          />

          <div className="flex justify-end">
            <Button
              variant="outline"
              size="md"
              leftIcon={<AppIcon name="gift" size={16} />}
              onClick={props.onOpenMyVoucherBag}
            >
              {t('vou_open_my_bag_btn')}
            </Button>
          </div>
        </div>
      ) : (
        <CatalogPreConfirmSection
          voucher={voucher}
          availableCoin={props.availableCoin}
          isRedeeming={props.isRedeeming}
          redeemErrorCode={props.redeemErrorCode}
          redeemErrorMessage={props.redeemErrorMessage}
          onConfirmRedeem={props.onConfirmRedeem}
          onDismissError={props.onDismissError}
        />
      )}

      <VoucherTermsMetadata
        benefit={voucher.benefit}
        conditions={voucher.conditions}
        validFrom={voucher.validFrom}
        validUntil={voucher.validUntil}
      />
    </div>
  );
};

/**
 * Renders the inline Owned Voucher Detail & Real Code Reveal step.
 *
 * @param props - Selected owned voucher item, reveal loading/error states, and reveal callback.
 * @returns Inline owned voucher detail panel inside `VoucherExchangeModal`.
 */
export const OwnedVoucherDetailStepPanel = (props: {
  ownedVoucher: UserOwnedVoucherItemDto;
  revealingUserVoucherId: string | null;
  revealError: string | null;
  onRevealCode: (params: { voucherId: string; userVoucherId: string }) => void;
  onDismissError?: () => void;
}) => {
  const t = useTranslations('Wallet');
  const { ownedVoucher } = props;

  const resolveStatusText = (status: OwnedVoucherStatus): string => {
    if (status === 'ISSUED') {
      return t('vou_owned_status_issued');
    }
    if (status === 'REDEEMED') {
      return t('vou_owned_status_redeemed');
    }
    if (status === 'EXPIRED') {
      return t('vou_owned_status_expired');
    }
    return t('vou_owned_status_revoked');
  };

  const isRewardWon = isRewardWonVoucher(ownedVoucher);

  return (
    <div className="flex flex-col gap-5">
      <div className="rounded-[24px] border border-[#DAD6CE] bg-[#F7F5F0] p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div
              className={`flex h-13 w-13 shrink-0 items-center justify-center rounded-2xl ${
                isRewardWon ? 'bg-[#ECEEFB]' : 'bg-[#E2F1EE]'
              }`}
            >
              <FeatureIcon name={isRewardWon ? 'lucky-spin' : 'gift-card'} size={32} />
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={resolveOwnedVoucherBadgeVariant(ownedVoucher.status)}>
                  {resolveStatusText(ownedVoucher.status)}
                </Badge>
                <Badge
                  variant={isRewardWon ? 'warning' : 'primary'}
                  icon={<AppIcon name={isRewardWon ? 'sparkle' : 'coin'} size={12} />}
                >
                  {isRewardWon ? t('vou_origin_reward_badge') : t('vou_origin_exchanged_badge')}
                </Badge>
                {ownedVoucher.partnerName && (
                  <Badge variant="tag" icon={<AppIcon name="tag" size={11} />}>
                    {ownedVoucher.partnerName}
                  </Badge>
                )}
                <Badge variant="neutral">
                  {isRewardWon
                    ? t('vou_won_free_label')
                    : t('vou_paid_coins', { coins: formatCoinAmount(ownedVoucher.costCoinPaid) })}
                </Badge>
              </div>

              <h3 className="mt-2 text-xl font-extrabold tracking-tight text-[#1C1F26]">
                {ownedVoucher.title}
              </h3>
              {ownedVoucher.description && (
                <p className="mt-1 text-sm font-medium text-[#5B6170]">
                  {ownedVoucher.description}
                </p>
              )}
              <p className="mt-1 text-xs font-medium text-[#5B6170]">
                {isRewardWon
                  ? t('vou_won_at', { date: formatDateTimeVi(ownedVoucher.issuedAt) })
                  : t('vou_issued_at', { date: formatDateTimeVi(ownedVoucher.issuedAt) })}
              </p>
            </div>
          </div>
        </div>
      </div>

      <OwnedCodeSecurityBox
        voucherId={ownedVoucher.voucherId}
        userVoucherId={ownedVoucher.userVoucherId}
        maskedCode={ownedVoucher.maskedCode}
        code={ownedVoucher.code}
        codeRevealed={ownedVoucher.codeRevealed}
        isRevealing={props.revealingUserVoucherId === ownedVoucher.userVoucherId}
        revealError={props.revealError}
        onRevealCode={props.onRevealCode}
        onDismissError={props.onDismissError}
      />

      <VoucherTermsMetadata
        benefit={ownedVoucher.benefit}
        conditions={ownedVoucher.conditions}
        validFrom={ownedVoucher.validFrom}
        validUntil={ownedVoucher.validUntil}
      />
    </div>
  );
};
