'use client';

/**
 * Bước Xác nhận Báo giá Quy đổi & Chọn Ngân hàng Nhận tiền (`WithdrawalQuoteConfirmStep`)
 * mở từ Tab 1 bên trong `CoinWithdrawalModal` (kèm nút `onBack` quay lại sửa số xu):
 * - Hiển thị `quoteId`, đếm ngược thời gian hiệu lực `expiresAt` (`mm:ss`), chi tiết phí & thực nhận VNĐ.
 * - Minh bạch trạng thái `coinLocked: false` (xu chưa khóa ở bước báo giá, chỉ khóa khi gửi đơn rút).
 * - Hiển thị thông báo khi hệ thống tự động lấy lại báo giá mới do `409 CONVERSION_QUOTE_OUTDATED` / `ALREADY_USED`.
 * - Chọn tài khoản ngân hàng thụ hưởng `ACTIVE` (hoặc thêm nhanh ngân hàng mới) và gửi `POST /wallet/withdrawals`.
 */

import { useEffect, useRef, useState } from 'react';
import { AppIcon } from '@/components/icons';
import { Badge, Button, Card, CoinBadge, InlineAlert, toast } from '@/components/ui';
import {
  calculateRemainingSeconds,
  formatCoinAmount,
  formatCountdownMmSs,
} from '@/features/billing/utils/billingHttp';
import type {
  BankAccountItemDto,
  BankVerificationStatus,
  ConversionQuoteResponseDto,
  WithdrawalErrorCode,
} from '@/features/wallet/types/withdrawal.types';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';
import {
  BankMonogramBadge,
  resolveBankBinDisplay,
  resolveBankVerificationBadgeVariant,
} from './WithdrawalBankAccountsStep';

/**
 * Resolves the `Badge` variant for the live quote countdown timer without nested ternaries.
 *
 * @param isExpired - Whether the quote TTL has elapsed or is inactive.
 * @param remainingSeconds - Remaining seconds before `expiresAt`.
 * @returns Appropriate `Badge` color variant.
 */
const resolveTtlBadgeVariant = (isExpired: boolean, remainingSeconds: number) => {
  if (isExpired) {
    return 'error';
  }
  if (remainingSeconds <= 30) {
    return 'warning';
  }
  return 'primary';
};

/**
 * Renders the breakdown card of the active conversion quote (`quoteId`, TTL, gross, fee, net VND).
 *
 * @param props - Active quote DTO, remaining seconds, and expiration flag.
 * @returns Quote financial breakdown card.
 */
const QuoteBreakdownSummaryCard = (props: {
  quote: ConversionQuoteResponseDto;
  remainingSeconds: number;
  isExpired: boolean;
}) => (
  <Card variant="muted" padding="md" radius="lg" className="bg-gm-canvas">
    <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-gm-outline pb-3.5">
      <div>
        <p className="text-xs font-semibold text-gm-ink-muted">Mã báo giá</p>
        <p className="mt-0.5 font-mono text-xs font-semibold text-gm-ink">{props.quote.quoteId}</p>
      </div>

      <Badge
        variant={resolveTtlBadgeVariant(props.isExpired, props.remainingSeconds)}
        icon={<AppIcon name="clock" size={12} />}
      >
        {props.isExpired ? 'Đã hết hạn' : `Hiệu lực ${formatCountdownMmSs(props.remainingSeconds)}`}
      </Badge>
    </div>

    <div className="mt-3.5 space-y-2.5 text-sm">
      <div className="flex items-center justify-between gap-3">
        <span className="font-medium text-gm-ink-muted">Số xu quy đổi</span>
        <CoinBadge amount={props.quote.coinAmount} size="sm" />
      </div>

      <div className="flex items-center justify-between gap-3">
        <span className="font-medium text-gm-ink-muted">Tỷ giá chốt</span>
        <span className="font-semibold text-gm-ink tabular-nums">
          {`${formatCoinAmount(props.quote.coinUnit)} xu = ${formatCurrencyVnd(props.quote.vndUnit)}`}
        </span>
      </div>

      <div className="flex items-center justify-between gap-3">
        <span className="font-medium text-gm-ink-muted">Thành tiền trước phí</span>
        <span className="font-semibold text-gm-ink tabular-nums">
          {formatCurrencyVnd(props.quote.grossVnd)}
        </span>
      </div>

      <div className="flex items-center justify-between gap-3">
        <span className="font-medium text-gm-ink-muted">Phí xử lý chi trả</span>
        <span className="font-semibold text-gm-error tabular-nums">
          −{formatCurrencyVnd(props.quote.feeVnd)}
        </span>
      </div>

      <div className="flex items-center justify-between gap-3 rounded-gm-tile border border-gm-outline bg-gm-primary-soft/75 px-3.5 py-3">
        <span className="text-sm font-semibold text-gm-success">Số tiền thực nhận</span>
        <span className="text-xl font-semibold tracking-tight text-gm-primary-ink tabular-nums">
          {formatCurrencyVnd(props.quote.netVnd)}
        </span>
      </div>
    </div>

    <div className="mt-3 flex items-start gap-2 rounded-gm-tile bg-gm-surface/85 px-3 py-2 text-xs font-medium text-gm-ink-muted">
      <AppIcon name="info" size={15} className="mt-0.5 shrink-0 text-gm-primary-ink" />
      <span>
        Báo giá chưa khóa số dư của bạn. Xu chỉ được tạm khóa ngay khi bạn bấm gửi yêu cầu rút tiền.
      </span>
    </div>
  </Card>
);

/**
 * Maps bank verification status to its Vietnamese label.
 *
 * @param status - Bank verification status enum.
 * @returns Vietnamese status label.
 */
const resolveVerifyLabel = (status: BankVerificationStatus): string => {
  if (status === 'VERIFIED') {
    return 'Đã xác minh';
  }
  if (status === 'PENDING_PROVIDER') {
    return 'Chờ đối soát';
  }
  if (status === 'FAILED') {
    return 'Xác minh lỗi';
  }
  return 'Chưa xác minh';
};

/**
 * Renders the beneficiary bank account selection list on the quote confirmation step.
 *
 * @param props - Active bank accounts, selected ID, quota flag, and selection/add callbacks.
 * @returns Selectable bank cards or empty prompt to add a bank account.
 */
const BeneficiaryBankSelector = (props: {
  activeBanks: BankAccountItemDto[];
  selectedBankAccountId: string;
  canAddMoreBanks: boolean;
  onSelectBankAccount: (bankAccountId: string) => void;
  onOpenAddBank: () => void;
}) => (
  <div className="flex flex-col gap-2.5">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <h3 className="text-sm font-semibold text-gm-ink">Chọn tài khoản ngân hàng nhận tiền</h3>

      {props.canAddMoreBanks && (
        <Button
          variant="ghost"
          size="sm"
          leftIcon={<AppIcon name="plus" size={14} />}
          onClick={props.onOpenAddBank}
        >
          Thêm tài khoản khác
        </Button>
      )}
    </div>

    {props.activeBanks.length === 0 ? (
      <Card
        variant="muted"
        padding="md"
        className="flex flex-col items-center gap-3 border-dashed bg-gm-canvas text-center"
      >
        <p className="text-sm font-semibold text-gm-ink">Chưa có tài khoản ngân hàng nhận tiền</p>
        <p className="max-w-md text-xs font-medium text-gm-ink-muted">
          Thêm ít nhất một tài khoản ngân hàng chính chủ để nhận tiền chuyển khoản.
        </p>
        <Button
          variant="secondary"
          size="sm"
          leftIcon={<AppIcon name="plus" size={15} />}
          onClick={props.onOpenAddBank}
        >
          Thêm ngân hàng
        </Button>
      </Card>
    ) : (
      <div className="grid grid-cols-1 gap-2.5">
        {props.activeBanks.map((bank) => {
          const isSelected = bank.id === props.selectedBankAccountId;
          const binText = resolveBankBinDisplay(bank);

          return (
            <button
              key={bank.id}
              type="button"
              onClick={() => {
                props.onSelectBankAccount(bank.id);
              }}
              className={`flex cursor-pointer items-center justify-between gap-3 rounded-gm-tile border p-3.5 text-left transition-all ${
                isSelected
                  ? 'border-gm-primary bg-gm-primary-soft/65 ring-1 ring-gm-primary'
                  : 'border-gm-outline bg-gm-surface hover:bg-gm-canvas'
              }`}
            >
              <div className="flex min-w-0 items-center gap-3">
                <BankMonogramBadge bankName={bank.bankName} />
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-sm font-semibold text-gm-ink">{bank.bankName}</span>
                    <Badge variant={resolveBankVerificationBadgeVariant(bank.verificationStatus)}>
                      {resolveVerifyLabel(bank.verificationStatus)}
                    </Badge>
                  </div>
                  <p className="mt-0.5 font-mono text-xs font-semibold tracking-wider text-gm-ink">
                    {bank.maskedAccount}
                  </p>
                  <p className="truncate text-xs font-medium text-gm-ink-muted">
                    {bank.accountName} · {`BIN ${binText}`}
                  </p>
                </div>
              </div>

              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                  isSelected
                    ? 'border-gm-primary bg-gm-primary text-white'
                    : 'border-gm-outline bg-gm-surface'
                }`}
              >
                {isSelected && <AppIcon name="check" size={12} />}
              </span>
            </button>
          );
        })}
      </div>
    )}
  </div>
);

/**
 * Renders localized domain error feedback for `POST /wallet/withdrawals` rejections.
 *
 * @param props - Error code, fallback message, and dismiss callback.
 * @returns Error `InlineAlert` or `null` when idle.
 */
const WithdrawalSubmitErrorBanner = (props: {
  errorCode: WithdrawalErrorCode | null;
  errorMessage: string | null;
  onDismiss: () => void;
}) => {
  if (
    props.errorCode === 'CONVERSION_QUOTE_OUTDATED' ||
    props.errorCode === 'CONVERSION_QUOTE_ALREADY_USED'
  ) {
    return null;
  }

  if (!props.errorCode && !props.errorMessage) {
    return null;
  }

  const resolveMessage = (): string => {
    if (props.errorCode === 'CONVERSION_NET_AMOUNT_BELOW_MIN') {
      return 'Số tiền thực nhận sau khi trừ phí thấp hơn mức tối thiểu cho phép.';
    }
    if (props.errorCode === 'INSUFFICIENT_WITHDRAWABLE_COIN') {
      return 'Số dư xu được phép rút không đủ để thực hiện giao dịch này.';
    }
    if (props.errorCode === 'WITHDRAWAL_COOLDOWN_ACTIVE') {
      return 'Bạn vừa tạo yêu cầu rút tiền gần đây và đang trong thời gian chờ giữa hai lần rút.';
    }
    if (props.errorCode === 'DAILY_WITHDRAWAL_QUOTA_EXCEEDED') {
      return 'Bạn đã đạt giới hạn số lần hoặc hạn mức rút tiền trong ngày.';
    }
    if (props.errorCode === 'WITHDRAWAL_NOT_ALLOWED') {
      return 'Tài khoản hiện không được phép tạo yêu cầu rút tiền theo chính sách.';
    }
    return props.errorMessage ?? 'Yêu cầu rút tiền chưa thể ghi nhận lúc này.';
  };

  return (
    <InlineAlert
      variant="error"
      title="Chưa thể gửi yêu cầu rút tiền"
      message={resolveMessage()}
      onClose={props.onDismiss}
    />
  );
};

/**
 * Renders the Quote Confirmation & Bank Selection sub-step (`WithdrawalQuoteConfirmStep`).
 *
 * @param props - Active quote, bank list, selection, loading/error states, and action callbacks.
 * @returns Complete quote confirmation view inside `CoinWithdrawalModal`.
 */
export const WithdrawalQuoteConfirmStep = (props: {
  quote: ConversionQuoteResponseDto;
  bankAccounts: BankAccountItemDto[];
  bankActiveCount: number;
  bankMaxAllowed: number;
  selectedBankAccountId: string;
  isRefreshingQuote: boolean;
  isSubmitting: boolean;
  submitError: string | null;
  submitErrorCode: WithdrawalErrorCode | null;
  quoteAutoRefreshedCode: 'CONVERSION_QUOTE_OUTDATED' | 'CONVERSION_QUOTE_ALREADY_USED' | null;
  onSelectBankAccount: (bankAccountId: string) => void;
  onOpenAddBank: () => void;
  onRefreshQuote: () => void;
  onSubmitWithdrawal: () => void;
  onDismissFeedback: () => void;
}) => {
  const [nowMs, setNowMs] = useState(() => Date.now());
  const onDismissFeedbackRef = useRef(props.onDismissFeedback);

  useEffect(() => {
    onDismissFeedbackRef.current = props.onDismissFeedback;
  });

  useEffect(() => {
    const timerId = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);

    return () => {
      window.clearInterval(timerId);
    };
  }, [props.quote.expiresAt, props.quote.quoteId]);

  useEffect(() => {
    if (!props.quoteAutoRefreshedCode) {
      return;
    }

    const autoRefreshMessage =
      props.quoteAutoRefreshedCode === 'CONVERSION_QUOTE_ALREADY_USED'
        ? 'Mã báo giá trước đã được sử dụng. Hệ thống vừa cấp mã báo giá mới để bạn kiểm tra.'
        : 'Tỷ giá hoặc thời hạn báo giá trước vừa thay đổi. Hệ thống đã tính lại báo giá mới nhất cho bạn.';

    toast.info('Đã tự động cập nhật báo giá mới', {
      message: autoRefreshMessage,
    });
    onDismissFeedbackRef.current();
  }, [props.quoteAutoRefreshedCode]);

  const remainingSeconds = calculateRemainingSeconds(props.quote.expiresAt, nowMs) ?? 0;
  const isExpired = remainingSeconds <= 0 || props.quote.status !== 'ACTIVE';
  const activeBanks = props.bankAccounts.filter((item) => item.status === 'ACTIVE');
  const hasValidBankSelection = activeBanks.some((item) => item.id === props.selectedBankAccountId);
  const canAddMoreBanks = props.bankMaxAllowed <= 0 || props.bankActiveCount < props.bankMaxAllowed;

  return (
    <div className="flex flex-col gap-4">
      <QuoteBreakdownSummaryCard
        quote={props.quote}
        remainingSeconds={remainingSeconds}
        isExpired={isExpired}
      />

      {isExpired && (
        <InlineAlert
          variant="warning"
          title="Báo giá đã hết thời gian hiệu lực"
          message="Lấy báo giá mới để cập nhật tỷ giá hiện hành trước khi gửi yêu cầu."
          actionLabel="Lấy lại báo giá mới"
          onActionClick={props.onRefreshQuote}
        />
      )}

      {!props.quote.withdrawalEligible && (
        <InlineAlert
          variant="warning"
          title="Tài khoản hiện chưa đủ điều kiện rút tiền"
          message={
            props.quote.withdrawalBlockedReason ??
            'Chính sách rút tiền hiện đang tạm khóa hoặc chưa mở cho tài khoản của bạn.'
          }
        />
      )}

      <WithdrawalSubmitErrorBanner
        errorCode={props.submitErrorCode}
        errorMessage={props.submitError}
        onDismiss={props.onDismissFeedback}
      />

      <BeneficiaryBankSelector
        activeBanks={activeBanks}
        selectedBankAccountId={props.selectedBankAccountId}
        canAddMoreBanks={canAddMoreBanks}
        onSelectBankAccount={props.onSelectBankAccount}
        onOpenAddBank={props.onOpenAddBank}
      />

      <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-gm-outline pt-3.5">
        {isExpired ? (
          <Button
            variant="primary"
            size="md"
            isLoading={props.isRefreshingQuote}
            loadingText="Đang lấy báo giá..."
            leftIcon={<AppIcon name="refresh" size={16} />}
            onClick={props.onRefreshQuote}
          >
            Lấy lại báo giá mới
          </Button>
        ) : (
          <Button
            variant="primary"
            size="md"
            disabled={
              !hasValidBankSelection || !props.quote.withdrawalEligible || props.isRefreshingQuote
            }
            isLoading={props.isSubmitting}
            loadingText="Đang gửi yêu cầu..."
            leftIcon={<AppIcon name="check" size={16} />}
            onClick={props.onSubmitWithdrawal}
          >
            {`Xác nhận rút ${formatCurrencyVnd(props.quote.netVnd)}`}
          </Button>
        )}
      </div>
    </div>
  );
};
