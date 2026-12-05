'use client';

/**
 * Hộp thoại Quy đổi Gift Coin sang VNĐ, Ngân hàng Thụ hưởng & Yêu cầu Rút Tiền (`CoinWithdrawalModal`)
 * mở trực tiếp tại `/vi-xu?modal=withdrawal` trong `Modal` (`size="lg"`), không tạo trang mới.
 * Hỗ trợ điều hướng đa bước mượt mà trong cùng 1 Modal qua nút `onBack` (`ArrowLeftIcon`):
 * - Màn gốc 3 Tab: 1. Quy đổi & Rút tiền | 2. Ngân hàng nhận tiền | 3. Lịch sử rút tiền.
 * - Bước con 1 (`quote-confirm`): Xác nhận báo giá `quoteId` (đếm ngược TTL) & chọn ngân hàng.
 * - Bước con 2 (`bank-add`): Form thêm tài khoản ngân hàng thụ hưởng (giữ số `0` đầu của `bankBin`).
 * - Bước con 3 (`timeline-detail`): Chi tiết đơn rút & đối soát trục thời gian `timeline`.
 */

import { useEffect } from 'react';
import { AppIcon, FeatureIcon } from '@/components/icons';
import { Badge, Button, CoinBadge, EmptyState, InlineAlert, Modal, Toast } from '@/components/ui';
import { formatCoinAmount, formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import {
  addBankAccount,
  clearBankLookupResult,
  clearWithdrawalFeedback,
  fetchBankAccounts,
  fetchConversionRate,
  fetchSupportedUserBanks,
  fetchWithdrawalDetail,
  fetchWithdrawals,
  lookupBankAccount,
  navigateWithdrawalBack,
  openAddBankStep,
  openWithdrawalTimelineStep,
  removeBankAccount,
  requestConversionQuote,
  selectBankAccountForWithdrawal,
  setCoinAmountDraft,
  setIncludeDisabledBanks,
  setWithdrawalHistoryFilters,
  setWithdrawalTab,
  submitWithdrawal,
  verifyBankAccount,
} from '@/features/wallet/slices/withdrawalSlice';
import type {
  ConversionRateResponseDto,
  LookupBankAccountInput,
  LookupBankAccountResponseDto,
  WithdrawalErrorCode,
  WithdrawalHistoryFiltersState,
  WithdrawalItemDto,
  WithdrawalListQueryParams,
  WithdrawalModalStepState,
  WithdrawalModalTab,
  WithdrawalPaginationMetaDto,
  WithdrawalStatus,
} from '@/features/wallet/types/withdrawal.types';
import { estimateConversionBreakdown } from '@/features/wallet/types/withdrawal.types';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';
import {
  createWithdrawalCoinAmountSchema,
  parseCoinAmountInput,
  WithdrawalStatusFilterSchema,
} from '@/validations/WithdrawalValidation';
import { WithdrawalBankAccountsStep } from './WithdrawalBankAccountsStep';
import { WithdrawalQuoteConfirmStep } from './WithdrawalQuoteConfirmStep';
import {
  resolveWithdrawalStatusBadgeVariant,
  WithdrawalTimelineDetailStep,
} from './WithdrawalTimelineDetailStep';

const HISTORY_STATUS_FILTERS: readonly ('ALL' | WithdrawalStatus)[] = [
  'ALL',
  'PENDING',
  'APPROVED',
  'PROCESSING_PAYOUT',
  'PAID',
  'REJECTED',
  'AUTO_REJECTED',
  'FAILED',
  'CANCELLED',
];

/**
 * Builds query parameters for `GET /wallet/withdrawals` from filter state.
 *
 * @param filters - Active withdrawal history filters.
 * @returns Sanitized query parameters object.
 */
const buildWithdrawalsQuery = (
  filters: WithdrawalHistoryFiltersState,
): WithdrawalListQueryParams => {
  if (filters.status === 'ALL') {
    return { page: filters.page, limit: filters.limit };
  }
  return { page: filters.page, limit: filters.limit, status: filters.status };
};

/**
 * Renders the 3-tab segmented switcher at the top of `CoinWithdrawalModal` root view.
 *
 * @param props - Active tab, bank active count, history total count, and tab change callback.
 * @returns Segmented tab switcher bar.
 */
const WithdrawalTabSwitcher = (props: {
  activeTab: WithdrawalModalTab;
  bankActiveCount: number;
  historyTotal: number;
  onSelectTab: (tab: WithdrawalModalTab) => void;
}) => (
  <div className="flex flex-wrap gap-1 rounded-2xl border border-[#ECE6DA] bg-[#FCF9F2] p-1 sm:inline-flex sm:rounded-full">
    <button
      type="button"
      onClick={() => {
        props.onSelectTab('convert');
      }}
      className={`cursor-pointer rounded-full px-3.5 py-2 text-xs font-bold transition-colors sm:px-4 sm:text-sm ${
        props.activeTab === 'convert'
          ? 'bg-white text-[#23272D] shadow-xs'
          : 'text-[#7D828A] hover:text-[#23272D]'
      }`}
    >
      Quy đổi & rút tiền
    </button>

    <button
      type="button"
      onClick={() => {
        props.onSelectTab('banks');
      }}
      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition-colors sm:px-4 sm:text-sm ${
        props.activeTab === 'banks'
          ? 'bg-white text-[#23272D] shadow-xs'
          : 'text-[#7D828A] hover:text-[#23272D]'
      }`}
    >
      <span>Ngân hàng nhận tiền</span>
      {props.bankActiveCount > 0 && (
        <span className="rounded-full bg-[#ECFDF5] px-2 py-0.5 text-[11px] font-extrabold text-[#15803D]">
          {props.bankActiveCount}
        </span>
      )}
    </button>

    <button
      type="button"
      onClick={() => {
        props.onSelectTab('history');
      }}
      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-2 text-xs font-bold transition-colors sm:px-4 sm:text-sm ${
        props.activeTab === 'history'
          ? 'bg-white text-[#23272D] shadow-xs'
          : 'text-[#7D828A] hover:text-[#23272D]'
      }`}
    >
      <span>Lịch sử rút tiền</span>
      {props.historyTotal > 0 && (
        <span className="rounded-full bg-[#FDF3D8] px-2 py-0.5 text-[11px] font-extrabold text-[#7A5300]">
          {props.historyTotal}
        </span>
      )}
    </button>
  </div>
);

/**
 * Renders the withdrawable vs available vs locked vs promo coin balance summary card in Tab 1.
 *
 * @param props - Active conversion rate DTO containing balance metrics.
 * @returns Warm-gold & mint balance breakdown card.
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
    <div className="rounded-3xl border border-[#ECE6DA] bg-[#FDF3D8] p-4.5 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-[11px] font-extrabold tracking-wider text-[#23272D]/75 uppercase">
            Số dư xu được phép rút thành tiền
          </p>
          <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
            <CoinBadge
              amount={props.rate.withdrawableCoinBalance}
              size="lg"
              className="border-[#23272D]/15 bg-white/90 px-3.5 py-1.5 text-xl font-black"
            />
            <span className="text-sm font-extrabold text-[#EF6B5B] sm:text-base">
              ≈ {formatCurrencyVnd(maxGrossEstimate)}
            </span>
          </div>
        </div>

        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white/80">
          <FeatureIcon name="coin" size={30} />
        </div>
      </div>

      <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
        <div className="rounded-2xl bg-white/80 px-3 py-2">
          <p className="text-[11px] font-semibold text-[#7D828A]">Số dư khả dụng</p>
          <p className="mt-0.5 text-sm font-extrabold text-[#23272D]">
            {`${formatCoinAmount(props.rate.availableCoin)} xu`}
          </p>
        </div>

        <div className="rounded-2xl bg-white/80 px-3 py-2">
          <p className="text-[11px] font-semibold text-[#7D828A]">Xu đang tạm khóa</p>
          <p className="mt-0.5 text-sm font-extrabold text-[#7A5300]">
            {`${formatCoinAmount(props.rate.lockedCoin)} xu`}
          </p>
        </div>

        <div className="col-span-2 rounded-2xl bg-white/80 px-3 py-2 sm:col-span-1">
          <p className="text-[11px] font-semibold text-[#7D828A]">
            {props.rate.allowPromoCashout
              ? 'Xu không thuộc nguồn rút'
              : 'Xu khuyến mãi (không rút)'}
          </p>
          <p className="mt-0.5 text-sm font-extrabold text-[#7D828A]">
            {`${formatCoinAmount(nonCashoutCoins)} xu`}
          </p>
        </div>
      </div>
    </div>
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

      <Toast
        isOpen={Boolean(quoteErrorText)}
        variant="error"
        title="Chưa thể tạo báo giá quy đổi"
        message={quoteErrorText ?? ''}
        onClose={props.onDismissError}
      />

      <div className="grid grid-cols-2 gap-2.5 rounded-2xl border border-[#ECE6DA] bg-[#FCF9F2] p-3.5 text-xs sm:grid-cols-4">
        <div>
          <p className="font-semibold text-[#7D828A]">Tỷ giá áp dụng</p>
          <p className="mt-0.5 font-extrabold text-[#23272D]">
            {`${formatCoinAmount(props.rate.coinUnit)} xu = ${formatCurrencyVnd(props.rate.vndUnit)}`}
          </p>
        </div>

        <div>
          <p className="font-semibold text-[#7D828A]">Biểu phí rút</p>
          <p className="mt-0.5 font-extrabold text-[#23272D]">{resolveFeePolicyText()}</p>
        </div>

        <div>
          <p className="font-semibold text-[#7D828A]">Hạn mức mỗi lần</p>
          <p className="mt-0.5 font-extrabold text-[#23272D]">
            {`${formatCoinAmount(props.rate.minCoinAmount)} – ${formatCoinAmount(props.rate.maxCoinAmount)} xu`}
          </p>
        </div>

        <div>
          <p className="font-semibold text-[#7D828A]">Thực nhận tối thiểu</p>
          <p className="mt-0.5 font-extrabold text-[#EF6B5B]">
            {formatCurrencyVnd(props.rate.minNetVnd)}
          </p>
        </div>
      </div>

      <div className="rounded-3xl border border-[#ECE6DA] bg-white p-4.5 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="wd-coin-amount-input" className="text-sm font-extrabold text-[#23272D]">
            Số xu muốn quy đổi
          </label>

          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              disabled={policyBlocked}
              onClick={() => {
                props.onChangeDraft(String(props.rate.minCoinAmount));
              }}
              className="cursor-pointer rounded-full border border-[#ECE6DA] bg-[#FCF9F2] px-2.5 py-1 text-xs font-bold text-[#23272D] hover:bg-[#F3EFE6] disabled:opacity-50"
            >
              Tối thiểu
            </button>

            {halfCoins > props.rate.minCoinAmount && (
              <button
                type="button"
                disabled={policyBlocked}
                onClick={() => {
                  props.onChangeDraft(String(halfCoins));
                }}
                className="cursor-pointer rounded-full border border-[#ECE6DA] bg-[#FCF9F2] px-2.5 py-1 text-xs font-bold text-[#23272D] hover:bg-[#F3EFE6] disabled:opacity-50"
              >
                50%
              </button>
            )}

            {maxAllowedCoins >= props.rate.minCoinAmount && (
              <button
                type="button"
                disabled={policyBlocked}
                onClick={() => {
                  props.onChangeDraft(String(maxAllowedCoins));
                }}
                className="cursor-pointer rounded-full bg-[#FDE8E1] px-2.5 py-1 text-xs font-extrabold text-[#EF6B5B] hover:bg-[#ECFDF5] disabled:opacity-50"
              >
                Tối đa rút được
              </button>
            )}
          </div>
        </div>

        <div className="mt-2.5 flex items-center gap-2 rounded-2xl border border-[#ECE6DA] bg-[#FCF9F2] px-3.5 py-2 focus-within:border-[#EF6B5B] focus-within:bg-white">
          <FeatureIcon name="coin" size={22} />
          <input
            id="wd-coin-amount-input"
            type="text"
            inputMode="numeric"
            placeholder={`Tối thiểu ${formatCoinAmount(props.rate.minCoinAmount)} xu`}
            disabled={policyBlocked || props.isRequestingQuote}
            value={props.coinAmountDraft}
            onChange={(event) => {
              props.onChangeDraft(event.target.value);
            }}
            className="w-full bg-transparent text-lg font-extrabold text-[#23272D] placeholder-[#7D828A] outline-none"
          />
          <span className="shrink-0 text-xs font-extrabold text-[#7D828A] uppercase">Xu</span>
        </div>

        {inputErrorHint && (
          <p className="mt-1.5 text-xs font-semibold text-[#C83E3B]" role="alert">
            {inputErrorHint}
          </p>
        )}

        <div className="mt-4 space-y-2 rounded-2xl border border-[#F3EFE6] bg-[#FCF9F2] p-3.5 text-xs sm:text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium text-[#7D828A]">Giá trị quy đổi tạm tính</span>
            <span className="font-bold text-[#23272D]">{formatCurrencyVnd(preview.grossVnd)}</span>
          </div>
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium text-[#7D828A]">Phí dịch vụ dự kiến</span>
            <span className="font-bold text-[#C83E3B]">−{formatCurrencyVnd(preview.feeVnd)}</span>
          </div>
          <div className="flex items-center justify-between gap-2 border-t border-[#ECE6DA] pt-2">
            <span className="font-extrabold text-[#23272D]">Thực nhận ước tính</span>
            <span className="text-base font-black text-[#EF6B5B]">
              {formatCurrencyVnd(preview.netVnd)}
            </span>
          </div>
        </div>

        <div className="mt-4 flex justify-end">
          <Button
            variant="primary"
            size="md"
            fullWidth
            disabled={!canSubmitQuote}
            isLoading={props.isRequestingQuote}
            loadingText="Đang lấy báo giá..."
            leftIcon={<AppIcon name="arrow-right" size={16} />}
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
    </div>
  );
};

/**
 * Renders Tab 1 (`Quy đổi & Rút tiền`) with loading skeleton, error fallback, or calculator form.
 *
 * @param props - Rate DTO, loading/error states, coin draft, quote error, and callbacks.
 * @returns Tab 1 conversion calculator view.
 */
const ConversionCalculatorTabPanel = (props: {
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
        <div className="h-36 animate-pulse rounded-3xl bg-[#FDF3D8]/70" />
        <div className="h-20 animate-pulse rounded-2xl bg-[#F3EFE6]" />
        <div className="h-44 animate-pulse rounded-3xl bg-[#F3EFE6]" />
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

/**
 * Renders loading skeletons, empty state, or withdrawal history cards without nested ternaries.
 *
 * @param props - Loading flag, items, status label resolver, and selection/switch callbacks.
 * @returns Withdrawal history list content.
 */
const WithdrawalHistoryListContent = (props: {
  isLoading: boolean;
  items: WithdrawalItemDto[];
  resolveStatusLabel: (status: WithdrawalStatus) => string;
  onSelectWithdrawal: (withdrawalId: string) => void;
  onGoToConvertTab: () => void;
}) => {
  if (props.isLoading) {
    return (
      <div className="flex flex-col gap-3" aria-busy="true">
        {[1, 2, 3].map((skeletonId) => (
          <div
            key={skeletonId}
            className="h-24 animate-pulse rounded-3xl border border-[#ECE6DA] bg-[#F3EFE6]"
          />
        ))}
      </div>
    );
  }

  if (props.items.length === 0) {
    return (
      <EmptyState
        mascotVariant="empty"
        mascotSize={84}
        title="Chưa có yêu cầu rút tiền nào"
        description="Các đơn quy đổi Gift Coin sang VNĐ và trạng thái chi trả sẽ hiển thị tại đây."
        actionLabel="Tạo yêu cầu rút tiền"
        onActionClick={props.onGoToConvertTab}
      />
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {props.items.map((item) => {
        const orderId = item.withdrawalId || item.id;
        const bankLabel = item.bankAccountSnapshot?.bankName ?? 'Tài khoản ngân hàng thụ hưởng';
        const maskedAccount = item.bankAccountSnapshot?.maskedAccount ?? '';

        return (
          <div
            key={orderId}
            className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-[#ECE6DA] bg-white p-4 transition-shadow hover:shadow-[0_8px_22px_rgba(28,31,38,0.07)]"
          >
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={resolveWithdrawalStatusBadgeVariant(item.status)}>
                  {props.resolveStatusLabel(item.status)}
                </Badge>
                <span className="font-mono text-xs font-bold text-[#7D828A]">#{orderId}</span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <span className="text-base font-black text-[#EF6B5B]">
                  {formatCurrencyVnd(item.netVnd)}
                </span>
                <span className="text-xs font-semibold text-[#7D828A]">
                  ({`${formatCoinAmount(item.coinAmount)} xu`})
                </span>
              </div>

              <p className="truncate text-xs font-medium text-[#7D828A]">
                {bankLabel} {maskedAccount && `· ${maskedAccount}`} ·{' '}
                {formatDateTimeVi(item.createdAt)}
              </p>
            </div>

            <Button
              variant="secondary"
              size="sm"
              rightIcon={<AppIcon name="chevron-right" size={15} />}
              onClick={() => {
                props.onSelectWithdrawal(orderId);
              }}
            >
              Chi tiết
            </Button>
          </div>
        );
      })}
    </div>
  );
};

/**
 * Maps a withdrawal status filter option to its Vietnamese label.
 *
 * @param status - Withdrawal status or `ALL`.
 * @returns Vietnamese status filter label.
 */
const resolveFilterLabel = (status: 'ALL' | WithdrawalStatus): string => {
  if (status === 'ALL') {
    return 'Tất cả';
  }
  if (status === 'PENDING') {
    return 'Chờ duyệt';
  }
  if (status === 'APPROVED') {
    return 'Đã duyệt';
  }
  if (status === 'PROCESSING_PAYOUT') {
    return 'Đang chuyển khoản';
  }
  if (status === 'PAID') {
    return 'Đã chi trả';
  }
  if (status === 'REJECTED') {
    return 'Từ chối';
  }
  if (status === 'AUTO_REJECTED') {
    return 'Tự động từ chối';
  }
  if (status === 'FAILED') {
    return 'Chi trả lỗi';
  }
  return 'Đã hủy';
};

/**
 * Renders Tab 3 (`Lịch sử rút tiền`) with status filter pills and withdrawal order list.
 *
 * @param props - Withdrawal items, filter state, loading/error flags, and selection callbacks.
 * @returns Tab 3 withdrawal history panel.
 */
const WithdrawalHistoryTabPanel = (props: {
  items: WithdrawalItemDto[];
  filters: WithdrawalHistoryFiltersState;
  isLoading: boolean;
  errorMessage: string | null;
  onSelectStatus: (status: 'ALL' | WithdrawalStatus) => void;
  onSelectWithdrawal: (withdrawalId: string) => void;
  onGoToConvertTab: () => void;
  onRetry: () => void;
  onDismissError?: () => void;
}) => (
  <div className="flex flex-col gap-4">
    <div className="flex flex-wrap items-center gap-1.5">
      {HISTORY_STATUS_FILTERS.map((option) => {
        const isActive = props.filters.status === option;
        return (
          <button
            key={option}
            type="button"
            onClick={() => {
              const parsed = WithdrawalStatusFilterSchema.safeParse(option);
              if (parsed.success) {
                props.onSelectStatus(parsed.data);
              }
            }}
            className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${
              isActive
                ? 'bg-[#15803D] text-white'
                : 'border border-[#ECE6DA] bg-[#FCF9F2] text-[#7D828A] hover:bg-[#F3EFE6]'
            }`}
          >
            {resolveFilterLabel(option)}
          </button>
        );
      })}
    </div>

    <Toast
      isOpen={Boolean(props.errorMessage)}
      variant="error"
      title="Không thể tải lịch sử rút tiền"
      message={props.errorMessage ?? ''}
      actionLabel="Tải lại"
      onActionClick={props.onRetry}
      onClose={props.onDismissError}
    />

    <WithdrawalHistoryListContent
      isLoading={props.isLoading}
      items={props.items}
      resolveStatusLabel={resolveFilterLabel}
      onSelectWithdrawal={props.onSelectWithdrawal}
      onGoToConvertTab={props.onGoToConvertTab}
    />
  </div>
);

/**
 * Renders pagination controls for Tab 3 (`Lịch sử rút tiền`) in the `CoinWithdrawalModal` footer.
 *
 * @param props - Pagination metadata, loading flag, page change handler, and modal close callback.
 * @returns Modal footer bar.
 */
const WithdrawalPaginationFooter = (props: {
  meta: WithdrawalPaginationMetaDto;
  isLoading: boolean;
  onChangePage: (nextPage: number) => void;
  onClose: () => void;
}) => {
  const safeTotalPages = Math.max(1, props.meta.totalPages);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <span className="text-xs font-semibold text-[#7D828A]">
        {`Trang ${props.meta.page}/${safeTotalPages} · Tổng ${props.meta.total} đơn`}
      </span>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={!props.meta.hasPrev || props.isLoading}
          onClick={() => {
            props.onChangePage(Math.max(1, props.meta.page - 1));
          }}
        >
          Trang trước
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={!props.meta.hasNext || props.isLoading}
          onClick={() => {
            props.onChangePage(props.meta.page + 1);
          }}
        >
          Trang sau
        </Button>
        <Button variant="ghost" size="sm" onClick={props.onClose}>
          Quay lại Ví Gift Coin
        </Button>
      </div>
    </div>
  );
};

/**
 * Resolves header `title`, `subtitle`, and `backLabel` according to the active step inside `CoinWithdrawalModal`.
 *
 * @param step - Active multi-step state.
 * @param labels - Localized strings for each step header.
 * @returns Header copy configuration.
 */
const resolveModalHeaderCopy = (
  step: WithdrawalModalStepState,
  labels: {
    rootTitle: string;
    rootSubtitle: string;
    quoteTitle: string;
    quoteSubtitle: string;
    backEditCoins: string;
    addBankTitle: string;
    addBankSubtitle: string;
    backToQuote: string;
    backToBanks: string;
    timelineTitle: string;
    timelineSubtitle: string;
    backToHistory: string;
  },
) => {
  if (step.mode === 'quote-confirm') {
    return {
      title: labels.quoteTitle,
      subtitle: labels.quoteSubtitle,
      backLabel: labels.backEditCoins,
    };
  }
  if (step.mode === 'bank-add') {
    return {
      title: labels.addBankTitle,
      subtitle: labels.addBankSubtitle,
      backLabel: step.returnTo === 'quote-confirm' ? labels.backToQuote : labels.backToBanks,
    };
  }
  if (step.mode === 'timeline-detail') {
    return {
      title: labels.timelineTitle,
      subtitle: labels.timelineSubtitle,
      backLabel: labels.backToHistory,
    };
  }
  return {
    title: labels.rootTitle,
    subtitle: labels.rootSubtitle,
    backLabel: labels.backEditCoins,
  };
};

/**
 * Renders the Gift Coin Conversion, Beneficiary Banks & Cashout Withdrawal Modal (`CoinWithdrawalModal`)
 * directly on `/vi-xu?modal=withdrawal` (`Modal size="lg"`).
 *
 * @param props - Modal open flag, fallback available coin balance, and URL close callback.
 * @returns Multi-step `Modal` element connected to `withdrawalSlice`.
 */
export const CoinWithdrawalModal = (props: {
  isOpen: boolean;
  availableCoin: number;
  onClose: () => void;
}) => {
  const dispatch = useAppDispatch();

  const activeTab = useAppSelector((state) => state.withdrawal.activeTab);
  const step = useAppSelector((state) => state.withdrawal.step);
  const coinAmountDraft = useAppSelector((state) => state.withdrawal.coinAmountDraft);

  const conversionRate = useAppSelector((state) => state.withdrawal.conversionRate);
  const rateStatus = useAppSelector((state) => state.withdrawal.rateStatus);
  const rateError = useAppSelector((state) => state.withdrawal.rateError);

  const activeQuote = useAppSelector((state) => state.withdrawal.activeQuote);
  const quoteStatus = useAppSelector((state) => state.withdrawal.quoteStatus);
  const quoteError = useAppSelector((state) => state.withdrawal.quoteError);
  const quoteErrorCode = useAppSelector((state) => state.withdrawal.quoteErrorCode);
  const quoteAutoRefreshedCode = useAppSelector((state) => state.withdrawal.quoteAutoRefreshedCode);

  const bankAccounts = useAppSelector((state) => state.withdrawal.bankAccounts);
  const bankActiveCount = useAppSelector((state) => state.withdrawal.bankActiveCount);
  const bankMaxAllowed = useAppSelector((state) => state.withdrawal.bankMaxAllowed);
  const includeDisabledBanks = useAppSelector((state) => state.withdrawal.includeDisabledBanks);
  const selectedBankAccountId = useAppSelector((state) => state.withdrawal.selectedBankAccountId);
  const banksStatus = useAppSelector((state) => state.withdrawal.banksStatus);
  const banksError = useAppSelector((state) => state.withdrawal.banksError);
  const supportedBanks = useAppSelector((state) => state.withdrawal.supportedBanks);

  const bankMutationStatus = useAppSelector((state) => state.withdrawal.bankMutationStatus);
  const bankMutationError = useAppSelector((state) => state.withdrawal.bankMutationError);
  const bankMutationErrorCode = useAppSelector((state) => state.withdrawal.bankMutationErrorCode);
  const deletingBankAccountId = useAppSelector((state) => state.withdrawal.deletingBankAccountId);
  const verifyingBankAccountId = useAppSelector((state) => state.withdrawal.verifyingBankAccountId);
  const bankVerifyResult = useAppSelector((state) => state.withdrawal.bankVerifyResult);
  const bankLookupStatus = useAppSelector((state) => state.withdrawal.bankLookupStatus);
  const bankLookupResult = useAppSelector((state) => state.withdrawal.bankLookupResult);
  const bankLookupError = useAppSelector((state) => state.withdrawal.bankLookupError);

  const handleLookupBankAccount = async (
    input: LookupBankAccountInput,
  ): Promise<LookupBankAccountResponseDto | null> => {
    const action = await dispatch(lookupBankAccount(input));
    if (action.meta.requestStatus === 'fulfilled' && action.payload && 'found' in action.payload) {
      return action.payload;
    }
    return null;
  };

  const submitStatus = useAppSelector((state) => state.withdrawal.submitStatus);
  const submitError = useAppSelector((state) => state.withdrawal.submitError);
  const submitErrorCode = useAppSelector((state) => state.withdrawal.submitErrorCode);

  const withdrawalItems = useAppSelector((state) => state.withdrawal.withdrawalItems);
  const withdrawalMeta = useAppSelector((state) => state.withdrawal.withdrawalMeta);
  const withdrawalFilters = useAppSelector((state) => state.withdrawal.withdrawalFilters);
  const withdrawalsStatus = useAppSelector((state) => state.withdrawal.withdrawalsStatus);
  const withdrawalsError = useAppSelector((state) => state.withdrawal.withdrawalsError);

  const selectedWithdrawalDetail = useAppSelector(
    (state) => state.withdrawal.selectedWithdrawalDetail,
  );
  const detailStatus = useAppSelector((state) => state.withdrawal.detailStatus);
  const detailError = useAppSelector((state) => state.withdrawal.detailError);

  useEffect(() => {
    if (!props.isOpen) {
      return;
    }

    dispatch(setWithdrawalTab('convert'));
    dispatch(clearWithdrawalFeedback());
  }, [dispatch, props.isOpen]);

  useEffect(() => {
    if (!props.isOpen || step.mode !== 'tabs' || activeTab !== 'convert') {
      return;
    }

    void dispatch(fetchConversionRate());
  }, [activeTab, dispatch, props.isOpen, step.mode]);

  useEffect(() => {
    if (!props.isOpen) {
      return;
    }

    void dispatch(fetchBankAccounts({ includeDisabled: includeDisabledBanks }));
  }, [dispatch, includeDisabledBanks, props.isOpen]);

  useEffect(() => {
    if (!props.isOpen || step.mode !== 'bank-add') {
      return;
    }

    void dispatch(fetchSupportedUserBanks());
  }, [dispatch, props.isOpen, step.mode]);

  useEffect(() => {
    if (!props.isOpen) {
      return;
    }

    if (step.mode === 'tabs' && (activeTab === 'history' || activeTab === 'convert')) {
      void dispatch(fetchWithdrawals(buildWithdrawalsQuery(withdrawalFilters)));
    }
  }, [activeTab, dispatch, props.isOpen, step.mode, withdrawalFilters]);

  useEffect(() => {
    if (!props.isOpen || step.mode !== 'timeline-detail') {
      return;
    }

    void dispatch(fetchWithdrawalDetail(step.withdrawalId));
  }, [dispatch, props.isOpen, step]);

  const headerCopy = resolveModalHeaderCopy(step, {
    rootTitle: 'Rút thưởng từ Ví Gift Coin',
    rootSubtitle:
      'Quy đổi Gift Coin hợp lệ sang VNĐ, quản lý ngân hàng thụ hưởng và theo dõi đối soát chi trả.',
    quoteTitle: 'Xác nhận báo giá & chọn ngân hàng',
    quoteSubtitle:
      'Kiểm tra số tiền thực nhận trong thời gian hiệu lực báo giá trước khi gửi yêu cầu.',
    backEditCoins: 'Sửa số xu',
    addBankTitle: 'Thêm tài khoản ngân hàng nhận tiền',
    addBankSubtitle: 'Nhập chính xác thông tin thụ hưởng để hệ thống chuyển khoản chi trả.',
    backToQuote: 'Quay lại báo giá',
    backToBanks: 'Danh sách ngân hàng',
    timelineTitle: 'Chi tiết tiến trình đơn rút tiền',
    timelineSubtitle: 'Đối soát trạng thái khóa xu, thông tin thụ hưởng và lịch sử xử lý đơn.',
    backToHistory: 'Lịch sử rút tiền',
  });

  const isSubStep = step.mode !== 'tabs';
  const displayedWithdrawableCoin = conversionRate?.withdrawableCoinBalance ?? 0;

  const showHistoryFooter = step.mode === 'tabs' && activeTab === 'history';
  const modalFooter = showHistoryFooter ? (
    <WithdrawalPaginationFooter
      meta={withdrawalMeta}
      isLoading={withdrawalsStatus === 'loading'}
      onChangePage={(nextPage) => {
        dispatch(setWithdrawalHistoryFilters({ page: nextPage }));
      }}
      onClose={props.onClose}
    />
  ) : undefined;

  return (
    <Modal
      isOpen={props.isOpen}
      onClose={props.onClose}
      onBack={
        isSubStep
          ? () => {
              dispatch(navigateWithdrawalBack());
            }
          : undefined
      }
      backLabel={headerCopy.backLabel}
      size="lg"
      title={headerCopy.title}
      subtitle={headerCopy.subtitle}
      headerExtra={
        <div className="hidden items-center gap-1.5 sm:flex">
          <span className="text-xs font-semibold text-[#7D828A]">Được phép rút</span>
          <CoinBadge amount={displayedWithdrawableCoin} size="sm" />
        </div>
      }
      footer={modalFooter}
    >
      <div className="flex flex-col gap-5">
        {step.mode === 'tabs' && (
          <WithdrawalTabSwitcher
            activeTab={activeTab}
            bankActiveCount={bankActiveCount}
            historyTotal={withdrawalMeta.total}
            onSelectTab={(tab) => {
              dispatch(setWithdrawalTab(tab));
            }}
          />
        )}

        {step.mode === 'quote-confirm' && activeQuote && (
          <WithdrawalQuoteConfirmStep
            key={activeQuote.quoteId}
            quote={activeQuote}
            bankAccounts={bankAccounts}
            bankActiveCount={bankActiveCount}
            bankMaxAllowed={bankMaxAllowed}
            selectedBankAccountId={selectedBankAccountId}
            isRefreshingQuote={quoteStatus === 'loading'}
            isSubmitting={submitStatus === 'loading'}
            submitError={submitError}
            submitErrorCode={submitErrorCode}
            quoteAutoRefreshedCode={quoteAutoRefreshedCode}
            onSelectBankAccount={(bankId) => {
              dispatch(selectBankAccountForWithdrawal(bankId));
            }}
            onOpenAddBank={() => {
              dispatch(openAddBankStep('quote-confirm'));
            }}
            onRefreshQuote={() => {
              void dispatch(
                requestConversionQuote({
                  coinAmount: activeQuote.coinAmount,
                }),
              );
            }}
            onSubmitWithdrawal={() => {
              void dispatch(
                submitWithdrawal({
                  quoteId: activeQuote.quoteId,
                  bankAccountId: selectedBankAccountId,
                  coinAmount: activeQuote.coinAmount,
                }),
              );
            }}
            onDismissFeedback={() => {
              dispatch(clearWithdrawalFeedback());
            }}
          />
        )}

        {step.mode === 'bank-add' && (
          <WithdrawalBankAccountsStep
            mode="form"
            items={bankAccounts}
            supportedBanks={supportedBanks}
            activeCount={bankActiveCount}
            maxAllowed={bankMaxAllowed}
            includeDisabled={includeDisabledBanks}
            isLoading={banksStatus === 'loading'}
            isMutating={bankMutationStatus === 'loading'}
            isLookingUpBank={bankLookupStatus === 'loading'}
            bankLookupResult={bankLookupResult}
            bankLookupError={bankLookupError}
            deletingBankAccountId={deletingBankAccountId}
            listError={banksError}
            mutationError={bankMutationError}
            mutationErrorCode={bankMutationErrorCode}
            onToggleIncludeDisabled={(next) => {
              dispatch(setIncludeDisabledBanks(next));
            }}
            onOpenAddForm={() => {
              dispatch(openAddBankStep('banks'));
            }}
            onSubmitAddBank={(input) => {
              void dispatch(addBankAccount(input));
            }}
            onLookupBankAccount={handleLookupBankAccount}
            onClearBankLookup={() => {
              dispatch(clearBankLookupResult());
            }}
            onDeleteBank={(input) => {
              void dispatch(removeBankAccount(input));
            }}
            onRetryList={() => {
              void dispatch(fetchBankAccounts({ includeDisabled: includeDisabledBanks }));
            }}
            onDismissError={() => {
              dispatch(clearWithdrawalFeedback());
            }}
          />
        )}

        {step.mode === 'timeline-detail' && (
          <WithdrawalTimelineDetailStep
            withdrawal={selectedWithdrawalDetail}
            isLoading={detailStatus === 'loading'}
            errorMessage={detailError}
            justCreated={step.justCreated}
            onRetry={() => {
              void dispatch(fetchWithdrawalDetail(step.withdrawalId));
            }}
            onDismissError={() => {
              dispatch(clearWithdrawalFeedback());
            }}
          />
        )}

        {step.mode === 'tabs' && activeTab === 'convert' && (
          <ConversionCalculatorTabPanel
            rate={conversionRate}
            isLoadingRate={rateStatus === 'loading'}
            rateError={rateError}
            coinAmountDraft={coinAmountDraft}
            isRequestingQuote={quoteStatus === 'loading'}
            quoteError={quoteError}
            quoteErrorCode={quoteErrorCode}
            onChangeDraft={(next) => {
              dispatch(setCoinAmountDraft(next));
            }}
            onRequestQuote={(coinAmount) => {
              void dispatch(requestConversionQuote({ coinAmount }));
            }}
            onRetryRate={() => {
              void dispatch(fetchConversionRate());
            }}
            onDismissError={() => {
              dispatch(clearWithdrawalFeedback());
            }}
          />
        )}

        {step.mode === 'tabs' && activeTab === 'banks' && (
          <WithdrawalBankAccountsStep
            mode="list"
            items={bankAccounts}
            activeCount={bankActiveCount}
            maxAllowed={bankMaxAllowed}
            includeDisabled={includeDisabledBanks}
            isLoading={banksStatus === 'loading'}
            isMutating={bankMutationStatus === 'loading'}
            deletingBankAccountId={deletingBankAccountId}
            verifyingBankAccountId={verifyingBankAccountId}
            verifyResult={bankVerifyResult}
            listError={banksError}
            mutationError={bankMutationError}
            mutationErrorCode={bankMutationErrorCode}
            onToggleIncludeDisabled={(next) => {
              dispatch(setIncludeDisabledBanks(next));
            }}
            onOpenAddForm={() => {
              dispatch(openAddBankStep('banks'));
            }}
            onSubmitAddBank={(input) => {
              void dispatch(addBankAccount(input));
            }}
            onVerifyBank={(id) => {
              void dispatch(verifyBankAccount({ id }));
            }}
            onDeleteBank={(input) => {
              void dispatch(removeBankAccount(input));
            }}
            onRetryList={() => {
              void dispatch(fetchBankAccounts({ includeDisabled: includeDisabledBanks }));
            }}
            onDismissError={() => {
              dispatch(clearWithdrawalFeedback());
            }}
          />
        )}

        {step.mode === 'tabs' && activeTab === 'history' && (
          <WithdrawalHistoryTabPanel
            items={withdrawalItems}
            filters={withdrawalFilters}
            isLoading={withdrawalsStatus === 'loading'}
            errorMessage={withdrawalsError}
            onSelectStatus={(status) => {
              dispatch(setWithdrawalHistoryFilters({ status }));
            }}
            onSelectWithdrawal={(withdrawalId) => {
              dispatch(openWithdrawalTimelineStep(withdrawalId));
            }}
            onGoToConvertTab={() => {
              dispatch(setWithdrawalTab('convert'));
            }}
            onRetry={() => {
              void dispatch(fetchWithdrawals(buildWithdrawalsQuery(withdrawalFilters)));
            }}
            onDismissError={() => {
              dispatch(clearWithdrawalFeedback());
            }}
          />
        )}
      </div>
    </Modal>
  );
};
