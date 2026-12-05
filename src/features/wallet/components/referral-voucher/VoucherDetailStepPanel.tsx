'use client';

/**
 * Các màn hình bước con hiển thị ngay bên trong `VoucherExchangeModal` (kèm nút `onBack` trên header):
 * 1. `CatalogRedeemStepPanel`: Xem chi tiết điều kiện, đối chiếu số dư và xác nhận đổi xu (`POST /vouchers/:id/redeem`).
 * 2. `OwnedVoucherDetailStepPanel`: Xem voucher đã sở hữu (mặc định `maskedCode`) và bấm "Hiện mã thật"
 *    (`GET /vouchers/:voucherId?userVoucherId=<id>&revealCode=true`).
 */

import { useEffect, useRef, useState } from 'react';
import { AppIcon } from '@/components/icons';
import { Badge, Button, Card, CoinBadge, InlineAlert, toast } from '@/components/ui';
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
    <Card
      variant="muted"
      padding="md"
      className="border-[1.5px] border-dashed border-gm-outline bg-gm-canvas"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-gm-ink-muted">Mã ưu đãi voucher</p>
          <p className="mt-1.5 font-mono text-lg font-semibold tracking-widest text-gm-ink sm:text-xl">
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
              {copiedCode ? 'Đã chép mã' : 'Sao chép mã'}
            </Button>
          ) : (
            <Button
              variant="secondary"
              size="sm"
              isLoading={props.isRevealing}
              loadingText="Đang giải mã..."
              leftIcon={<AppIcon name="eye" size={16} />}
              onClick={() => {
                props.onRevealCode({
                  voucherId: props.voucherId,
                  userVoucherId: props.userVoucherId,
                });
              }}
            >
              Hiện mã thật
            </Button>
          )}
        </div>
      </div>

      {!isUnmasked && (
        <p className="mt-2.5 text-xs font-medium text-gm-ink-muted">
          Vì lý do bảo mật, hệ thống chỉ hiển thị mã đầy đủ khi bạn bấm nút Hiện mã thật.
        </p>
      )}

      {props.revealError && (
        <div className="mt-3">
          <InlineAlert
            variant="error"
            title="Không thể hiển thị mã thật"
            message={props.revealError}
            onClose={props.onDismissError}
          />
        </div>
      )}
    </Card>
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
  const resolveValidityText = (): string => {
    if (!props.validUntil) {
      return 'Không giới hạn ngày hết hạn';
    }
    if (props.validFrom) {
      return `${formatDateTimeVi(props.validFrom)} → ${formatDateTimeVi(props.validUntil)}`;
    }
    return `HSD: ${formatDateTimeVi(props.validUntil)}`;
  };

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {props.benefit && (
        <Card variant="muted" padding="sm" className="bg-gm-surface">
          <p className="text-xs font-semibold text-gm-ink-muted">Quyền lợi ưu đãi</p>
          <p className="mt-1 text-sm font-semibold text-gm-ink">{props.benefit}</p>
        </Card>
      )}

      <Card variant="muted" padding="sm" className="bg-gm-surface">
        <p className="text-xs font-semibold text-gm-ink-muted">Thời hạn hiệu lực</p>
        <p className="mt-1 text-sm font-semibold text-gm-ink">{resolveValidityText()}</p>
      </Card>

      <Card variant="muted" padding="sm" className="bg-gm-surface sm:col-span-2">
        <p className="text-xs font-semibold text-gm-ink-muted">Điều kiện áp dụng</p>
        <p className="mt-1 text-sm leading-relaxed font-medium text-gm-ink-muted">
          {props.conditions ??
            'Áp dụng theo điều khoản chương trình của GiftMatch và đối tác phát hành.'}
        </p>
      </Card>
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
  if (props.outOfStock) {
    return <InlineAlert variant="warning" message="Voucher này vừa hết suất phát hành." />;
  }
  if (props.quotaExceeded) {
    return (
      <InlineAlert
        variant="warning"
        message="Bạn đã đạt giới hạn số lần đổi tối đa cho voucher này."
      />
    );
  }
  if (props.insufficientCoins) {
    return (
      <InlineAlert
        variant="warning"
        message={`Bạn cần tích lũy thêm ${formatCoinAmount(props.missingCoins)} xu để đổi voucher này.`}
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
  const outOfStock = !props.voucher.inStock || props.voucher.availableQuantity <= 0;
  const quotaExceeded =
    typeof props.voucher.remainingQuotaForMe === 'number' && props.voucher.remainingQuotaForMe <= 0;
  const insufficientCoins = props.availableCoin < props.voucher.costCoin;
  const canSubmitRedeem =
    !outOfStock && !quotaExceeded && !insufficientCoins && props.voucher.isRedeemable;

  const resolveRedeemErrorText = (): string | null => {
    if (!props.redeemErrorCode && !props.redeemErrorMessage) {
      return null;
    }
    const errorMap: Partial<Record<VoucherErrorCode, string>> = {
      INSUFFICIENT_COIN_BALANCE: 'Số dư Gift Coin khả dụng không đủ để đổi voucher này.',
      VOUCHER_NOT_ACTIVE: 'Chương trình voucher này hiện chưa mở hoặc đã tạm dừng.',
      VOUCHER_EXPIRED: 'Đợt phát hành voucher này đã hết thời hạn.',
      VOUCHER_OUT_OF_STOCK: 'Voucher này vừa hết suất phát hành.',
      VOUCHER_USER_QUOTA_EXCEEDED: 'Bạn đã đạt giới hạn số lần đổi tối đa cho voucher này.',
    };
    if (props.redeemErrorCode && errorMap[props.redeemErrorCode]) {
      return errorMap[props.redeemErrorCode] ?? null;
    }
    return props.redeemErrorMessage ?? 'Không thể hoàn tất giao dịch đổi voucher lúc này.';
  };

  const domainErrorText = resolveRedeemErrorText();

  return (
    <>
      {domainErrorText && (
        <InlineAlert
          variant="error"
          title="Chưa thể đổi voucher"
          message={domainErrorText}
          onClose={props.onDismissError}
        />
      )}

      <Card variant="muted" padding="md" className="bg-gm-surface">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <p className="text-xs font-semibold text-gm-ink-muted">Mức xu quy đổi</p>
            <div className="mt-1">
              <CoinBadge amount={props.voucher.costCoin} size="sm" />
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-gm-ink-muted">Số dư khả dụng hiện tại</p>
            <div className="mt-1">
              <CoinBadge amount={props.availableCoin} size="sm" />
            </div>
          </div>

          <div>
            <p className="text-xs font-semibold text-gm-ink-muted">Số dư dự kiến sau khi đổi</p>
            <p className="mt-1.5 text-sm font-semibold text-gm-ink tabular-nums">
              {insufficientCoins
                ? '—'
                : `${formatCoinAmount(Math.max(0, props.availableCoin - props.voucher.costCoin))} Xu`}
            </p>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-gm-outline pt-3 text-xs font-semibold text-gm-ink-muted">
          <span>{`Giới hạn tối đa ${props.voucher.maxPerUser} lượt/tài khoản`}</span>
          {typeof props.voucher.remainingQuotaForMe === 'number' && (
            <span>{`Còn ${props.voucher.remainingQuotaForMe}/${props.voucher.maxPerUser} lượt đổi`}</span>
          )}
        </div>
      </Card>

      {!domainErrorText && (
        <CatalogPrecheckAlert
          outOfStock={outOfStock}
          quotaExceeded={quotaExceeded}
          insufficientCoins={insufficientCoins}
          missingCoins={Math.max(0, props.voucher.costCoin - props.availableCoin)}
        />
      )}

      <div className="flex justify-end">
        <Button
          variant="primary"
          size="lg"
          isLoading={props.isRedeeming}
          loadingText="Đang đổi voucher..."
          disabled={!canSubmitRedeem}
          leftIcon={<AppIcon name="gift" size={18} />}
          onClick={props.onConfirmRedeem}
        >
          {`Xác nhận đổi ${formatCoinAmount(props.voucher.costCoin)} xu`}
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
  const announcedRedeemedIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (!props.lastRedeemedVoucher) {
      announcedRedeemedIdRef.current = null;
      return;
    }
    if (announcedRedeemedIdRef.current === props.lastRedeemedVoucher.userVoucherId) {
      return;
    }
    announcedRedeemedIdRef.current = props.lastRedeemedVoucher.userVoucherId;
    toast.success('Đổi voucher thành công', {
      message: `Số dư khả dụng mới của bạn là ${formatCoinAmount(props.lastRedeemedVoucher.walletBalance.availableCoin)} xu. Bấm Hiện mã thật bên dưới khi sẵn sàng sử dụng.`,
    });
  }, [props.lastRedeemedVoucher]);

  const defaultPartner = props.voucher.sourceType === 'INTERNAL' ? 'Ưu đãi GiftMatch' : 'Đối tác';
  const partnerLabel = props.voucher.partnerName ?? defaultPartner;
  const outOfStock = !props.voucher.inStock || props.voucher.availableQuantity <= 0;

  return (
    <div className="flex flex-col gap-5">
      <Card variant="muted" padding="md" radius="lg" className="bg-gm-canvas">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-gm-coin-soft text-gm-coin-ink">
              <AppIcon name="tag" size={22} />
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="tag" icon={<AppIcon name="tag" size={12} />}>
                  {partnerLabel}
                </Badge>
                <Badge variant={outOfStock ? 'error' : 'success'}>
                  {outOfStock ? 'Hết suất' : `Còn ${props.voucher.availableQuantity} suất`}
                </Badge>
              </div>

              <h3 className="mt-2 text-xl font-semibold tracking-tight text-gm-ink">
                {props.voucher.title}
              </h3>
              {props.voucher.description && (
                <p className="mt-1 text-sm font-medium text-gm-ink-muted">
                  {props.voucher.description}
                </p>
              )}
            </div>
          </div>

          <CoinBadge amount={props.voucher.costCoin} size="lg" />
        </div>
      </Card>

      {props.lastRedeemedVoucher ? (
        <div className="flex flex-col gap-4">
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
              Mở kho voucher của tôi
            </Button>
          </div>
        </div>
      ) : (
        <CatalogPreConfirmSection
          voucher={props.voucher}
          availableCoin={props.availableCoin}
          isRedeeming={props.isRedeeming}
          redeemErrorCode={props.redeemErrorCode}
          redeemErrorMessage={props.redeemErrorMessage}
          onConfirmRedeem={props.onConfirmRedeem}
          onDismissError={props.onDismissError}
        />
      )}

      <VoucherTermsMetadata
        benefit={props.voucher.benefit}
        conditions={props.voucher.conditions}
        validFrom={props.voucher.validFrom}
        validUntil={props.voucher.validUntil}
      />
    </div>
  );
};

/**
 * Maps owned voucher status to its Vietnamese text label.
 *
 * @param status - Owned voucher status enum.
 * @returns Vietnamese status text.
 */
const resolveStatusText = (status: OwnedVoucherStatus): string => {
  if (status === 'ISSUED') {
    return 'Chưa dùng';
  }
  if (status === 'REDEEMED') {
    return 'Đã dùng';
  }
  if (status === 'EXPIRED') {
    return 'Hết hạn';
  }
  return 'Đã thu hồi';
};

/**
 * Renders the inline Owned Voucher Detail & Real Code Reveal step.
 *
 * @param props - Selected owned voucher item, reveal loading/error states, and reveal callback.
 * @returns Inline owned voucher detail panel inside `VoucherVaultModal`.
 */
export const OwnedVoucherDetailStepPanel = (props: {
  ownedVoucher: UserOwnedVoucherItemDto;
  revealingUserVoucherId: string | null;
  revealError: string | null;
  onRevealCode: (params: { voucherId: string; userVoucherId: string }) => void;
  onDismissError?: () => void;
}) => {
  const isRewardWon = isRewardWonVoucher(props.ownedVoucher);

  return (
    <div className="flex flex-col gap-5">
      <Card variant="muted" padding="md" radius="lg" className="bg-gm-canvas">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
                isRewardWon
                  ? 'bg-gm-coin-soft text-gm-coin-ink'
                  : 'bg-gm-primary-soft text-gm-primary-ink'
              }`}
            >
              <AppIcon name={isRewardWon ? 'wheel' : 'tag'} size={22} />
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={resolveOwnedVoucherBadgeVariant(props.ownedVoucher.status)}>
                  {resolveStatusText(props.ownedVoucher.status)}
                </Badge>
                <Badge
                  variant={isRewardWon ? 'warning' : 'primary'}
                  icon={<AppIcon name={isRewardWon ? 'sparkle' : 'coin'} size={12} />}
                >
                  {isRewardWon ? 'Trúng thưởng' : 'Đổi bằng xu'}
                </Badge>
                {props.ownedVoucher.partnerName && (
                  <Badge variant="tag" icon={<AppIcon name="tag" size={11} />}>
                    {props.ownedVoucher.partnerName}
                  </Badge>
                )}
                <Badge variant="neutral">
                  {isRewardWon
                    ? 'Trúng thưởng · Miễn phí'
                    : `Đã đổi ${formatCoinAmount(props.ownedVoucher.costCoinPaid)} xu`}
                </Badge>
              </div>

              <h3 className="mt-2 text-xl font-semibold tracking-tight text-gm-ink">
                {props.ownedVoucher.title}
              </h3>
              {props.ownedVoucher.description && (
                <p className="mt-1 text-sm font-medium text-gm-ink-muted">
                  {props.ownedVoucher.description}
                </p>
              )}
              <p className="mt-1 text-xs font-medium text-gm-ink-muted">
                {isRewardWon
                  ? `Nhận thưởng lúc ${formatDateTimeVi(props.ownedVoucher.issuedAt)}`
                  : `Đổi lúc ${formatDateTimeVi(props.ownedVoucher.issuedAt)}`}
              </p>
            </div>
          </div>
        </div>
      </Card>

      <OwnedCodeSecurityBox
        voucherId={props.ownedVoucher.voucherId}
        userVoucherId={props.ownedVoucher.userVoucherId}
        maskedCode={props.ownedVoucher.maskedCode}
        code={props.ownedVoucher.code}
        codeRevealed={props.ownedVoucher.codeRevealed}
        isRevealing={props.revealingUserVoucherId === props.ownedVoucher.userVoucherId}
        revealError={props.revealError}
        onRevealCode={props.onRevealCode}
        onDismissError={props.onDismissError}
      />

      <VoucherTermsMetadata
        benefit={props.ownedVoucher.benefit}
        conditions={props.ownedVoucher.conditions}
        validFrom={props.ownedVoucher.validFrom}
        validUntil={props.ownedVoucher.validUntil}
      />
    </div>
  );
};
