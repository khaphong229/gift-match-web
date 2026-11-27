'use client';

/**
 * Bước Xác nhận Báo giá Quy đổi & Chọn Ngân hàng Nhận tiền (`WithdrawalQuoteConfirmStep`)
 * mở từ Tab 1 bên trong `CoinWithdrawalModal` (kèm nút `onBack` quay lại sửa số xu):
 * - Hiển thị `quoteId`, đếm ngược thời gian hiệu lực `expiresAt` (`mm:ss`), chi tiết phí & thực nhận VNĐ.
 * - Minh bạch trạng thái `coinLocked: false` (xu chưa khóa ở bước báo giá, chỉ khóa khi gửi đơn rút).
 * - Hiển thị thông báo khi hệ thống tự động lấy lại báo giá mới do `409 CONVERSION_QUOTE_OUTDATED` / `ALREADY_USED`.
 * - Chọn tài khoản ngân hàng thụ hưởng `ACTIVE` (hoặc thêm nhanh ngân hàng mới) và gửi `POST /wallet/withdrawals`.
 */

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { AppIcon } from '@/components/icons';
import { Badge, Button, CoinBadge, InlineAlert } from '@/components/ui';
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
}) => {
  const t = useTranslations('Wallet');

  return (
    <div className="rounded-3xl border border-[#F2B544]/60 bg-linear-to-br from-[#FBF0D9]/75 via-white to-[#F5F9F7] p-4.5 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-[#E8E2D5] pb-3.5">
        <div>
          <p className="text-[11px] font-extrabold tracking-wider text-[#5B6170] uppercase">
            {t('wd_quote_id_label')}
          </p>
          <p className="mt-0.5 font-mono text-xs font-bold text-[#1C1F26]">{props.quote.quoteId}</p>
        </div>

        <Badge
          variant={resolveTtlBadgeVariant(props.isExpired, props.remainingSeconds)}
          icon={<AppIcon name="clock" size={12} />}
        >
          {props.isExpired
            ? t('wd_quote_ttl_expired')
            : t('wd_quote_ttl_countdown', {
                time: formatCountdownMmSs(props.remainingSeconds),
              })}
        </Badge>
      </div>

      <div className="mt-3.5 space-y-2.5 text-sm">
        <div className="flex items-center justify-between gap-3">
          <span className="font-medium text-[#5B6170]">{t('wd_quote_coins_label')}</span>
          <CoinBadge amount={props.quote.coinAmount} size="sm" />
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="font-medium text-[#5B6170]">{t('wd_quote_rate_label')}</span>
          <span className="font-semibold text-[#1C1F26]">
            {t('wd_rate_formula', {
              coins: formatCoinAmount(props.quote.coinUnit),
              vnd: formatCurrencyVnd(props.quote.vndUnit),
            })}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="font-medium text-[#5B6170]">{t('wd_quote_gross_label')}</span>
          <span className="font-semibold text-[#1C1F26]">
            {formatCurrencyVnd(props.quote.grossVnd)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3">
          <span className="font-medium text-[#5B6170]">{t('wd_quote_fee_label')}</span>
          <span className="font-semibold text-[#C2321F]">
            −{formatCurrencyVnd(props.quote.feeVnd)}
          </span>
        </div>

        <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#B5DAC3] bg-[#E2F1EE]/75 px-3.5 py-3">
          <span className="text-sm font-extrabold text-[#153F2D]">{t('wd_quote_net_label')}</span>
          <span className="text-xl font-black tracking-tight text-[#0E7C6B]">
            {formatCurrencyVnd(props.quote.netVnd)}
          </span>
        </div>
      </div>

      <div className="mt-3 flex items-start gap-2 rounded-2xl bg-white/85 px-3 py-2 text-xs font-medium text-[#5B6170]">
        <AppIcon name="info" size={15} className="mt-0.5 shrink-0 text-[#0E7C6B]" />
        <span>{t('wd_quote_unlock_notice')}</span>
      </div>
    </div>
  );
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
}) => {
  const t = useTranslations('Wallet');

  const resolveVerifyLabel = (status: BankVerificationStatus): string => {
    if (status === 'VERIFIED') {
      return t('wd_bank_verify_verified');
    }
    if (status === 'PENDING_PROVIDER') {
      return t('wd_bank_verify_pending');
    }
    if (status === 'FAILED') {
      return t('wd_bank_verify_failed');
    }
    return t('wd_bank_verify_unverified');
  };

  return (
    <div className="flex flex-col gap-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-extrabold text-[#1C1F26]">{t('wd_select_bank_heading')}</h3>

        {props.canAddMoreBanks && (
          <Button
            variant="ghost"
            size="sm"
            leftIcon={<AppIcon name="plus" size={14} />}
            onClick={props.onOpenAddBank}
          >
            {t('wd_add_bank_inline_btn')}
          </Button>
        )}
      </div>

      {props.activeBanks.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-[#C9C5BD] bg-[#FAF8F4] p-5 text-center">
          <p className="text-sm font-bold text-[#1C1F26]">{t('wd_quote_no_bank_title')}</p>
          <p className="max-w-md text-xs font-medium text-[#5B6170]">
            {t('wd_quote_no_bank_desc')}
          </p>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<AppIcon name="plus" size={15} />}
            onClick={props.onOpenAddBank}
          >
            {t('wd_add_bank_btn')}
          </Button>
        </div>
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
                className={`flex cursor-pointer items-center justify-between gap-3 rounded-2xl border p-3.5 text-left transition-all ${
                  isSelected
                    ? 'border-[#0E7C6B] bg-[#E2F1EE]/65 ring-1 ring-[#0E7C6B]'
                    : 'border-[#E2DED6] bg-white hover:bg-[#FAF8F4]'
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <BankMonogramBadge bankName={bank.bankName} />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="text-sm font-extrabold text-[#1C1F26]">{bank.bankName}</span>
                      <Badge variant={resolveBankVerificationBadgeVariant(bank.verificationStatus)}>
                        {resolveVerifyLabel(bank.verificationStatus)}
                      </Badge>
                    </div>
                    <p className="mt-0.5 font-mono text-xs font-bold tracking-wider text-[#1C1F26]">
                      {bank.maskedAccount}
                    </p>
                    <p className="truncate text-xs font-medium text-[#5B6170]">
                      {bank.accountName} · {t('wd_bank_bin_badge', { bin: binText })}
                    </p>
                  </div>
                </div>

                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                    isSelected
                      ? 'border-[#0E7C6B] bg-[#0E7C6B] text-white'
                      : 'border-[#C9C5BD] bg-white'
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
};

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
  const t = useTranslations('Wallet');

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
      return t('wd_err_net_below_min');
    }
    if (props.errorCode === 'INSUFFICIENT_WITHDRAWABLE_COIN') {
      return t('wd_err_insufficient_withdrawable');
    }
    if (props.errorCode === 'WITHDRAWAL_COOLDOWN_ACTIVE') {
      return t('wd_err_cooldown_active');
    }
    if (props.errorCode === 'DAILY_WITHDRAWAL_QUOTA_EXCEEDED') {
      return t('wd_err_daily_quota_exceeded');
    }
    if (props.errorCode === 'WITHDRAWAL_NOT_ALLOWED') {
      return t('wd_err_not_allowed');
    }
    return props.errorMessage ?? t('wd_err_submit_generic');
  };

  return (
    <InlineAlert
      variant="error"
      title={t('wd_submit_err_title')}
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
  const t = useTranslations('Wallet');
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const timerId = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);

    return () => {
      window.clearInterval(timerId);
    };
  }, [props.quote.expiresAt, props.quote.quoteId]);

  const remainingSeconds = calculateRemainingSeconds(props.quote.expiresAt, nowMs) ?? 0;
  const isExpired = remainingSeconds <= 0 || props.quote.status !== 'ACTIVE';
  const activeBanks = props.bankAccounts.filter((item) => item.status === 'ACTIVE');
  const hasValidBankSelection = activeBanks.some((item) => item.id === props.selectedBankAccountId);
  const canAddMoreBanks = props.bankMaxAllowed <= 0 || props.bankActiveCount < props.bankMaxAllowed;

  const autoRefreshMessage =
    props.quoteAutoRefreshedCode === 'CONVERSION_QUOTE_ALREADY_USED'
      ? t('wd_quote_refreshed_used_desc')
      : t('wd_quote_refreshed_outdated_desc');

  return (
    <div className="flex flex-col gap-4">
      {props.quoteAutoRefreshedCode !== null && (
        <InlineAlert
          variant="info"
          title={t('wd_quote_refreshed_title')}
          message={autoRefreshMessage}
          onClose={props.onDismissFeedback}
        />
      )}

      <QuoteBreakdownSummaryCard
        quote={props.quote}
        remainingSeconds={remainingSeconds}
        isExpired={isExpired}
      />

      {isExpired && (
        <InlineAlert
          variant="warning"
          title={t('wd_quote_expired_title')}
          message={t('wd_quote_expired_desc')}
          actionLabel={t('wd_refresh_quote_btn')}
          onActionClick={props.onRefreshQuote}
        />
      )}

      {!props.quote.withdrawalEligible && (
        <InlineAlert
          variant="warning"
          title={t('wd_policy_ineligible_title')}
          message={props.quote.withdrawalBlockedReason ?? t('wd_policy_ineligible_desc')}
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

      <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#EFECE6] pt-3.5">
        {isExpired ? (
          <Button
            variant="primary"
            size="md"
            isLoading={props.isRefreshingQuote}
            loadingText={t('wd_quote_calculating_loading')}
            leftIcon={<AppIcon name="refresh" size={16} />}
            onClick={props.onRefreshQuote}
          >
            {t('wd_refresh_quote_btn')}
          </Button>
        ) : (
          <Button
            variant="primary"
            size="md"
            disabled={
              !hasValidBankSelection || !props.quote.withdrawalEligible || props.isRefreshingQuote
            }
            isLoading={props.isSubmitting}
            loadingText={t('wd_submitting_loading')}
            leftIcon={<AppIcon name="check" size={16} />}
            onClick={props.onSubmitWithdrawal}
          >
            {t('wd_confirm_withdraw_btn', {
              netVnd: formatCurrencyVnd(props.quote.netVnd),
            })}
          </Button>
        )}
      </div>
    </div>
  );
};
