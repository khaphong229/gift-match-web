'use client';

/**
 * Tab Quy đổi & Rút tiền (`WithdrawalCalculatorTab`) bên trong `CoinWithdrawalModal`:
 * hiển thị tóm tắt số dư xu được phép rút, biểu phí, máy tính số xu quy đổi kèm chip chọn nhanh
 * và nút tạo báo giá quy đổi (`POST /wallet/withdrawals/quote`).
 */

import { AppIcon } from '@/components/icons';
import { Button, Card, Chip, CoinBadge, InlineAlert, TextField } from '@/components/ui';
import { formatCoinAmount } from '@/features/billing/utils/billingHttp';
import type {
  ConversionRateResponseDto,
  WithdrawalErrorCode,
} from '@/features/wallet/types/withdrawal.types';
import { estimateConversionBreakdown } from '@/features/wallet/types/withdrawal.types';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';
import {
  createWithdrawalCoinAmountSchema,
  parseCoinAmountInput,
} from '@/validations/WithdrawalValidation';

/**
 * Renders the withdrawable vs available vs locked vs promo coin balance summary card in Tab 1.
 *
 * @param props - Active conversion rate DTO containing balance metrics.
 * @returns Warm-gold balance breakdown card.
 */
const ConversionBalancesCard = (props: { rate: ConversionRateResponseDto }) => {
  const nonCashoutCoins = Math.max(
    0,
    props.rate.availableCoin - props.rate.withdrawableCoinBalance,
  );
  const maxGrossEstimate = estimateConversionBreakdown(
    props.rate.withdrawableCoinBalance,
    props.rate,
  ).grossVnd;

  return (
    <Card
      variant="muted"
      padding="md"
      radius="lg"
      className="border-gm-border-gold/75 bg-gm-coin-soft/85"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-gm-ink-secondary">
            Số dư xu được phép rút thành tiền
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
            <CoinBadge
              amount={props.rate.withdrawableCoinBalance}
              size="lg"
              className="border-gm-outline bg-gm-surface px-3.5 py-1 text-xl font-bold"
            />
            <span
              className={`text-sm font-bold tabular-nums sm:text-base ${
                maxGrossEstimate > 0 ? 'text-gm-primary-ink' : 'text-gm-ink-secondary'
              }`}
            >
              ≈ {formatCurrencyVnd(maxGrossEstimate)}
            </span>
          </div>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full border border-gm-border-gold/75 bg-white/90 px-3 py-1.5 text-xs font-bold text-gm-coin-ink tabular-nums">
          <AppIcon name="coin" size={14} />
          <span>{`Tỷ giá: ${formatCoinAmount(props.rate.coinUnit)} xu = ${formatCurrencyVnd(props.rate.vndUnit)}`}</span>
        </span>
      </div>

      <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
        <div className="rounded-xl border border-gm-border-gold/35 bg-white/90 px-3 py-2">
          <p className="text-xs font-semibold text-gm-ink-muted">Số dư khả dụng</p>
          <p className="mt-0.5 text-sm font-bold text-gm-ink tabular-nums">
            {`${formatCoinAmount(props.rate.availableCoin)} xu`}
          </p>
        </div>

        <div className="rounded-xl border border-gm-border-gold/35 bg-white/90 px-3 py-2">
          <p className="text-xs font-semibold text-gm-ink-muted">Xu đang tạm khóa</p>
          <p className="mt-0.5 text-sm font-bold text-gm-coin-ink tabular-nums">
            {`${formatCoinAmount(props.rate.lockedCoin)} xu`}
          </p>
        </div>

        <div className="rounded-xl border border-gm-border-gold/35 bg-white/90 px-3 py-2">
          <p className="text-xs font-semibold text-gm-ink-muted">
            {props.rate.allowPromoCashout
              ? 'Xu không thuộc nguồn rút'
              : 'Xu khuyến mãi (không rút)'}
          </p>
          <p className="mt-0.5 text-sm font-bold text-gm-ink-secondary tabular-nums">
            {`${formatCoinAmount(nonCashoutCoins)} xu`}
          </p>
        </div>
      </div>
    </Card>
  );
};

/**
 * Renders the conversion calculator form once `ConversionRateResponseDto` has loaded.
 *
 * @param props - Non-null conversion rate DTO, coin draft, quote loading/error state, and callbacks.
 * @returns Loaded conversion calculator body.
 */
const ConversionCalculatorLoadedBody = (props: {
  rate: ConversionRateResponseDto;
  coinAmountDraft: string;
  isRequestingQuote: boolean;
  quoteError: string | null;
  quoteErrorCode: WithdrawalErrorCode | null;
  onChangeDraft: (next: string) => void;
  onRequestQuote: (coinAmount: number) => void;
  onDismissError: () => void;
}) => {
  const maxAllowedCoins =
    props.rate.maxCoinAmount > 0
      ? Math.min(props.rate.maxCoinAmount, props.rate.withdrawableCoinBalance)
      : props.rate.withdrawableCoinBalance;
  const halfCoins = Math.max(props.rate.minCoinAmount, Math.floor(maxAllowedCoins / 2));

  const parsedCoins = parseCoinAmountInput(props.coinAmountDraft);
  const amountSchema = createWithdrawalCoinAmountSchema({
    minCoinAmount: props.rate.minCoinAmount,
    maxCoinAmount: props.rate.maxCoinAmount,
    withdrawableCoinBalance: props.rate.withdrawableCoinBalance,
    minNetVnd: props.rate.minNetVnd,
    rate: props.rate,
  });

  const hasTypedValue = props.coinAmountDraft.trim().length > 0;
  const validationResult =
    parsedCoins === null ? { success: false } : amountSchema.safeParse(parsedCoins);
  const preview = estimateConversionBreakdown(parsedCoins ?? 0, props.rate);

  const resolveInputValidationHint = (): string | null => {
    if (!hasTypedValue) {
      return null;
    }
    if (parsedCoins === null) {
      return 'Số xu quy đổi phải là số nguyên dương.';
    }
    if (parsedCoins < props.rate.minCoinAmount) {
      return `Tối thiểu ${formatCoinAmount(props.rate.minCoinAmount)} xu cho mỗi lần quy đổi.`;
    }
    if (props.rate.maxCoinAmount > 0 && parsedCoins > props.rate.maxCoinAmount) {
      return `Vượt hạn mức tối đa ${formatCoinAmount(props.rate.maxCoinAmount)} xu mỗi lần rút.`;
    }
    if (parsedCoins > props.rate.withdrawableCoinBalance) {
      return `Vượt quá số dư được phép rút (${formatCoinAmount(props.rate.withdrawableCoinBalance)} xu).`;
    }
    if (props.rate.minNetVnd > 0 && preview.netVnd < props.rate.minNetVnd) {
      return `Tiền thực nhận sau phí chưa đạt mức tối thiểu ${formatCurrencyVnd(props.rate.minNetVnd)}.`;
    }
    return null;
  };

  const resolveFeePolicyText = (): string => {
    const bpsPercent = (props.rate.feeBps / 100).toFixed(props.rate.feeBps % 100 === 0 ? 0 : 2);
    if (props.rate.feeType === 'FLAT') {
      return formatCurrencyVnd(props.rate.flatFeeVnd);
    }
    if (props.rate.feeType === 'BPS') {
      return `${bpsPercent}%`;
    }
    return `${formatCurrencyVnd(props.rate.flatFeeVnd)} + ${bpsPercent}%`;
  };

  const resolveQuoteErrorText = (): string | null => {
    if (!props.quoteError && !props.quoteErrorCode) {
      return null;
    }
    if (props.quoteErrorCode === 'CONVERSION_NET_AMOUNT_BELOW_MIN') {
      return 'Số tiền thực nhận sau khi trừ phí thấp hơn mức tối thiểu cho phép.';
    }
    if (props.quoteErrorCode === 'INSUFFICIENT_WITHDRAWABLE_COIN') {
      return 'Số dư xu được phép rút không đủ để thực hiện giao dịch này.';
    }
    if (props.quoteErrorCode === 'WITHDRAWAL_COOLDOWN_ACTIVE') {
      return 'Bạn vừa tạo yêu cầu rút tiền gần đây và đang trong thời gian chờ giữa hai lần rút.';
    }
    if (props.quoteErrorCode === 'DAILY_WITHDRAWAL_QUOTA_EXCEEDED') {
      return 'Bạn đã đạt giới hạn số lần hoặc hạn mức rút tiền trong ngày.';
    }
    if (props.quoteErrorCode === 'WITHDRAWAL_NOT_ALLOWED') {
      return 'Tài khoản hiện không được phép tạo yêu cầu rút tiền theo chính sách.';
    }
    return props.quoteError;
  };

  const resolvePolicyBlockedReasonText = (): string => {
    const rawReason = props.rate.withdrawalBlockedReason?.trim().toUpperCase() ?? '';
    const minCoinsText = formatCoinAmount(props.rate.minCoinAmount);

    if (rawReason === 'WITHDRAWABLE_POLICY_NOT_ENABLED') {
      return 'Chính sách rút Gift Coin thành tiền mặt hiện chưa được bật trên hệ thống.';
    }
    if (rawReason === 'NO_WITHDRAWABLE_COIN_SOURCES_APPROVED') {
      return 'Hệ thống chưa phê duyệt nguồn Gift Coin nào được phép rút thành tiền mặt.';
    }
    if (rawReason === 'INSUFFICIENT_AVAILABLE_COIN') {
      return `Số dư khả dụng chưa đạt mức tối thiểu ${minCoinsText} xu để tạo yêu cầu rút tiền.`;
    }
    if (rawReason === 'INSUFFICIENT_WITHDRAWABLE_COIN_FROM_ALLOWED_SOURCES') {
      return props.rate.allowPromoCashout
        ? `Số dư xu khả dụng để rút chưa đạt mức tối thiểu ${minCoinsText} xu.`
        : `Số dư xu từ nguồn được phép rút chưa đạt tối thiểu ${minCoinsText} xu. Xu thưởng khuyến mãi/nhiệm vụ chỉ dùng để đổi voucher.`;
    }
    return 'Chính sách rút tiền hiện đang tạm khóa hoặc chưa mở cho tài khoản của bạn.';
  };

  const inputErrorHint = resolveInputValidationHint();
  const quoteErrorText = resolveQuoteErrorText();
  const policyBlocked = !props.rate.enabled || !props.rate.withdrawalEligible;
  const canSubmitQuote =
    !policyBlocked && parsedCoins !== null && validationResult.success && !props.isRequestingQuote;

  return (
    <div className="flex flex-col gap-4">
      <ConversionBalancesCard rate={props.rate} />

      {policyBlocked && (
        <InlineAlert
          variant="warning"
          title="Tài khoản hiện chưa đủ điều kiện rút tiền"
          message={resolvePolicyBlockedReasonText()}
        />
      )}

      {quoteErrorText && (
        <InlineAlert
          variant="error"
          title="Chưa thể tạo báo giá quy đổi"
          message={quoteErrorText}
          onClose={props.onDismissError}
        />
      )}

      <Card variant="default" padding="md" radius="lg" className="shadow-none">
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-12">
          <div className="flex flex-col justify-between gap-3.5 sm:col-span-7">
            <div>
              <TextField
                id="wd-coin-amount-input"
                label="Số xu muốn quy đổi"
                inputMode="numeric"
                placeholder={`Tối thiểu ${formatCoinAmount(props.rate.minCoinAmount)} xu`}
                disabled={policyBlocked || props.isRequestingQuote}
                value={props.coinAmountDraft}
                onChange={(event) => {
                  props.onChangeDraft(event.target.value);
                }}
                leftIcon={<AppIcon name="coin" size={18} className="text-gm-coin-ink" />}
                rightSlot={<span className="text-xs font-semibold text-gm-ink-muted">Xu</span>}
                error={inputErrorHint ?? undefined}
                inputClassName="text-lg font-semibold tabular-nums"
              />

              <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                <Chip
                  tone="filter"
                  disabled={policyBlocked}
                  isSelected={parsedCoins === props.rate.minCoinAmount}
                  onClick={() => {
                    props.onChangeDraft(String(props.rate.minCoinAmount));
                  }}
                >
                  {`Tối thiểu (${formatCoinAmount(props.rate.minCoinAmount)} xu)`}
                </Chip>

                {halfCoins > props.rate.minCoinAmount && (
                  <Chip
                    tone="filter"
                    disabled={policyBlocked}
                    isSelected={parsedCoins === halfCoins}
                    onClick={() => {
                      props.onChangeDraft(String(halfCoins));
                    }}
                  >
                    50% số dư
                  </Chip>
                )}

                {maxAllowedCoins >= props.rate.minCoinAmount && (
                  <Chip
                    tone="filter"
                    disabled={policyBlocked}
                    isSelected={parsedCoins === maxAllowedCoins}
                    onClick={() => {
                      props.onChangeDraft(String(maxAllowedCoins));
                    }}
                  >
                    Tối đa rút được
                  </Chip>
                )}
              </div>
            </div>

            <div className="grid grid-cols-3 gap-2 rounded-xl border border-gm-outline/80 bg-gm-canvas/80 px-3 py-2.5 text-xs">
              <div>
                <p className="font-medium text-gm-ink-muted">Biểu phí rút</p>
                <p className="mt-0.5 font-bold text-gm-ink tabular-nums">
                  {resolveFeePolicyText()}
                </p>
              </div>

              <div>
                <p className="font-medium text-gm-ink-muted">Hạn mức / lần</p>
                <p className="mt-0.5 font-bold text-gm-ink tabular-nums">
                  {`${formatCoinAmount(props.rate.minCoinAmount)} – ${formatCoinAmount(props.rate.maxCoinAmount)} xu`}
                </p>
              </div>

              <div>
                <p className="font-medium text-gm-ink-muted">Nhận tối thiểu</p>
                <p className="mt-0.5 font-bold text-gm-primary-ink tabular-nums">
                  {formatCurrencyVnd(props.rate.minNetVnd)}
                </p>
              </div>
            </div>
          </div>

          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-gm-outline bg-gm-canvas p-4 sm:col-span-5">
            <div className="space-y-2.5 text-xs sm:text-[13px]">
              <p className="text-[11px] font-bold tracking-wider text-gm-ink-secondary uppercase">
                Tạm tính quy đổi
              </p>

              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-gm-ink-muted">Giá trị quy đổi</span>
                <span className="font-semibold text-gm-ink tabular-nums">
                  {formatCurrencyVnd(preview.grossVnd)}
                </span>
              </div>

              <div className="flex items-center justify-between gap-2">
                <span className="font-medium text-gm-ink-muted">Phí dịch vụ dự kiến</span>
                <span
                  className={`font-semibold tabular-nums ${
                    preview.feeVnd > 0 ? 'text-gm-error' : 'text-gm-success'
                  }`}
                >
                  {preview.feeVnd > 0
                    ? `−${formatCurrencyVnd(preview.feeVnd)}`
                    : formatCurrencyVnd(0)}
                </span>
              </div>

              <div className="flex items-baseline justify-between gap-2 border-t border-gm-outline pt-2.5">
                <span className="font-bold text-gm-ink">Thực nhận ước tính</span>
                <span className="text-lg font-extrabold text-gm-primary-ink tabular-nums">
                  {formatCurrencyVnd(preview.netVnd)}
                </span>
              </div>
            </div>

            <Button
              variant="primary"
              size="md"
              fullWidth
              disabled={!canSubmitQuote}
              isLoading={props.isRequestingQuote}
              loadingText="Đang lấy báo giá..."
              rightIcon={<AppIcon name="arrow-right" size={16} />}
              onClick={() => {
                if (parsedCoins !== null) {
                  props.onRequestQuote(parsedCoins);
                }
              }}
            >
              Tính tiền thực nhận
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};

/**
 * Renders Tab 1 (`Quy đổi & Rút tiền`) with loading skeleton, error fallback, or calculator form.
 *
 * @param props - Rate DTO, loading/error states, coin draft, quote error, and callbacks.
 * @returns Tab 1 conversion calculator view.
 */
export const WithdrawalCalculatorTab = (props: {
  rate: ConversionRateResponseDto | null;
  isLoadingRate: boolean;
  rateError: string | null;
  coinAmountDraft: string;
  isRequestingQuote: boolean;
  quoteError: string | null;
  quoteErrorCode: WithdrawalErrorCode | null;
  onChangeDraft: (next: string) => void;
  onRequestQuote: (coinAmount: number) => void;
  onRetryRate: () => void;
  onDismissError: () => void;
}) => {
  if (props.isLoadingRate && !props.rate) {
    return (
      <div className="flex flex-col gap-3.5" aria-busy="true">
        <div className="h-36 animate-pulse rounded-gm-card-lg bg-gm-coin-soft/70" />
        <div className="h-20 animate-pulse rounded-gm-card bg-gm-surface-muted" />
        <div className="h-44 animate-pulse rounded-gm-card-lg bg-gm-surface-muted" />
      </div>
    );
  }

  if (!props.rate) {
    return (
      <InlineAlert
        variant="error"
        title="Không thể tải chính sách quy đổi"
        message={props.rateError ?? 'Chưa đồng bộ được tỷ giá và hạn mức rút xu từ hệ thống.'}
        actionLabel="Tải lại"
        onActionClick={props.onRetryRate}
      />
    );
  }

  return (
    <ConversionCalculatorLoadedBody
      rate={props.rate}
      coinAmountDraft={props.coinAmountDraft}
      isRequestingQuote={props.isRequestingQuote}
      quoteError={props.quoteError}
      quoteErrorCode={props.quoteErrorCode}
      onChangeDraft={props.onChangeDraft}
      onRequestQuote={props.onRequestQuote}
      onDismissError={props.onDismissError}
    />
  );
};
