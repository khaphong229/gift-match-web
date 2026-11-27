'use client';

/**
 * DirectDebitAuthorizeModal — Hộp thoại ủy quyền liên kết ngân hàng trích nợ tự động Tingee (`SVC-5`).
 *
 * Luồng 2 bước ngay trên `/thanh-toan` (không tạo trang mới):
 * 1. Chọn ngân hàng chứng thực từ `GET /subscriptions/direct-debit/banks` (giữ nguyên chuỗi `bankBin`).
 * 2. Nhập số điện thoại VN + đồng thuận điều khoản -> gửi `POST /subscriptions/direct-debit/authorize`.
 * 3. Đối soát trạng thái Mandate (`ACTIVE` / `PENDING` kèm `authorizationUrl` và tự động làm mới 5 giây).
 */

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { AppIcon, CheckIcon } from '@/components/icons';
import { Badge, Button, InlineAlert, Modal } from '@/components/ui';
import type {
  AuthorizeDirectDebitMandateRequestDto,
  AuthorizeDirectDebitMandateResponseDto,
  ChargeConfirmationState,
  DirectDebitBankItemDto,
  DirectDebitMandateStatusQueryDto,
  DirectDebitMandateStatusResponseDto,
  DirectDebitSupportedBanksResponseDto,
} from '@/features/billing/types';
import type { DirectDebitAuthorizeFormValues } from '@/validations/BillingValidation';
import { DirectDebitAuthorizeValidation } from '@/validations/BillingValidation';

const DIRECT_DEBIT_FORM_ID = 'direct-debit-authorize-form';
const MANDATE_POLL_INTERVAL_MS = 5000;

/**
 * Renders the bank logo with `next/image` (`unoptimized`) or falls back to a short-name monogram.
 *
 * @param props - Bank short name and nullable external logo URL.
 * @returns Rounded bank avatar element.
 */
const BankLogoAvatar = (props: { shortName: string; logoUrl: string | null }) => {
  const [hasImageError, setHasImageError] = useState(false);
  const monogram = props.shortName.trim().slice(0, 4).toUpperCase() || 'BANK';

  if (props.logoUrl && !hasImageError) {
    return (
      <span className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E2DED6] bg-white p-1">
        <Image
          src={props.logoUrl}
          alt={props.shortName}
          width={36}
          height={36}
          unoptimized
          onError={() => {
            setHasImageError(true);
          }}
          className="h-9 w-9 object-contain"
        />
      </span>
    );
  }

  return (
    <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#DAD6CE] bg-[#E2F1EE] text-[11px] font-extrabold text-[#0E7C6B]">
      {monogram}
    </span>
  );
};

/**
 * Polls Direct Debit mandate status every 5 seconds while mounted in PENDING verification state.
 *
 * @param props - Callback triggered on each polling interval.
 * @returns `null` because this helper only manages the background timer lifecycle.
 */
const MandatePendingPoller = (props: { onPoll: () => void }) => {
  const callbackRef = useRef(props.onPoll);

  useEffect(() => {
    callbackRef.current = props.onPoll;
  });

  useEffect(() => {
    const timerId = window.setInterval(() => {
      callbackRef.current();
    }, MANDATE_POLL_INTERVAL_MS);

    return () => {
      window.clearInterval(timerId);
    };
  }, []);

  return null;
};

/**
 * Maps `ChargeConfirmationState` enum values to localized user-facing descriptions.
 *
 * @param state - Charge confirmation policy returned by `SVC-5`.
 * @param labels - Localized strings for each confirmation mode.
 * @returns Localized explanation of how recurring charges are confirmed.
 */
const resolveChargeConfirmationText = (
  state: ChargeConfirmationState,
  labels: {
    awaiting: string;
    providerManaged: string;
    confirmedCycle: string;
    notApplicable: string;
  },
): string => {
  if (state === 'AWAITING_ACCOUNT_CONFIRMATION') {
    return labels.awaiting;
  }
  if (state === 'PROVIDER_MANAGED') {
    return labels.providerManaged;
  }
  if (state === 'CONFIRMED_FOR_CURRENT_CYCLE') {
    return labels.confirmedCycle;
  }
  return labels.notApplicable;
};

/**
 * Displays contextual error banners for Direct Debit mandate authorization failures.
 *
 * @param props - Backend error code, fallback message, and recovery callbacks.
 * @returns `InlineAlert` banner when an error is active, otherwise `null`.
 */
const DirectDebitErrorBanner = (props: {
  errorCode: string | null;
  errorMessage: string | null;
  onDismiss: () => void;
  onUseExistingMandate: () => void;
}) => {
  const t = useTranslations('Billing');

  if (!props.errorCode && !props.errorMessage) {
    return null;
  }

  let resolvedMessage = props.errorMessage ?? t('dd_err_generic');
  let actionLabel: string | undefined;
  let actionHandler: (() => void) | undefined;

  if (props.errorCode === 'UNSUPPORTED_DIRECT_DEBIT_BANK') {
    resolvedMessage = t('err_unsupported_dd_bank');
  } else if (props.errorCode === 'INVALID_BANK_BIN') {
    resolvedMessage = t('err_invalid_bank_bin');
  } else if (props.errorCode === 'INVALID_PHONE_NUMBER') {
    resolvedMessage = t('err_invalid_phone_number');
  } else if (props.errorCode === 'MANDATE_ALREADY_ACTIVE') {
    resolvedMessage = t('err_mandate_already_active');
    actionLabel = t('dd_use_active_mandate_btn');
    actionHandler = props.onUseExistingMandate;
  } else if (props.errorCode === 'IDEMPOTENCY_KEY_REUSED') {
    resolvedMessage = t('err_idempotency_reused');
  }

  return (
    <InlineAlert
      variant="error"
      title={t('dd_err_title')}
      message={resolvedMessage}
      actionLabel={actionLabel}
      onActionClick={actionHandler}
      onClose={props.onDismiss}
    />
  );
};

/**
 * Step 1: Certified Tingee Direct Debit bank selection list.
 *
 * @param props - Supported bank catalog, selected BIN string, and selection/reload handlers.
 * @returns Bank list grid preserving leading zeros in `bankBin`.
 */
const BankSelectStep = (props: {
  supportedBanks: DirectDebitSupportedBanksResponseDto | null;
  selectedBankBin: string;
  searchQuery: string;
  onSearchChange: (query: string) => void;
  onSelectBank: (bank: DirectDebitBankItemDto) => void;
  onReloadBanks: () => void;
}) => {
  const t = useTranslations('Billing');
  const sortedBanks = (props.supportedBanks?.banks ?? []).toSorted(
    (left, right) => left.displayOrder - right.displayOrder,
  );
  const normalizedQuery = props.searchQuery.trim().toLowerCase();
  const filteredBanks =
    normalizedQuery.length === 0
      ? sortedBanks
      : sortedBanks.filter(
          (bank) =>
            bank.shortName.toLowerCase().includes(normalizedQuery) ||
            bank.bankName.toLowerCase().includes(normalizedQuery) ||
            bank.bankCode.toLowerCase().includes(normalizedQuery) ||
            bank.bankBin.toLowerCase().includes(normalizedQuery),
        );
  const isUatEnvironment = props.supportedBanks?.environment === 'uat';

  return (
    <div className="flex flex-col gap-4">
      {props.supportedBanks?.providerBlocker && (
        <InlineAlert
          variant="warning"
          title={t('dd_blocker_title')}
          message={props.supportedBanks.providerBlocker}
        />
      )}

      {isUatEnvironment && (
        <div className="flex items-center justify-between gap-2 rounded-2xl bg-[#FBF0D9] px-3.5 py-2.5 text-xs font-semibold text-[#7A5300]">
          <span>{t('dd_uat_env_notice')}</span>
          <Badge variant="warning">{t('dd_uat_badge')}</Badge>
        </div>
      )}

      {sortedBanks.length === 0 ? (
        <div className="flex flex-col items-center gap-3 rounded-2xl border border-dashed border-[#DAD6CE] bg-[#F7F5F0] p-6 text-center">
          <p className="text-sm font-bold text-[#1C1F26]">{t('dd_banks_empty_title')}</p>
          <p className="text-xs font-medium text-[#5B6170]">{t('dd_banks_empty_desc')}</p>
          <Button variant="secondary" size="sm" onClick={props.onReloadBanks}>
            {t('dd_reload_banks_btn')}
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          <div className="flex h-11 items-center gap-2 rounded-xl border border-[#C9C5BD] bg-white px-3.5 focus-within:border-[#0E7C6B]">
            <AppIcon name="search" size={16} className="shrink-0 text-[#5B6170]" />
            <input
              type="search"
              value={props.searchQuery}
              onChange={(event) => {
                props.onSearchChange(event.target.value);
              }}
              placeholder={t('dd_search_bank_placeholder')}
              aria-label={t('dd_search_bank_placeholder')}
              className="min-w-0 flex-1 bg-transparent text-sm font-medium text-[#1C1F26] placeholder-[#A9AEB8] outline-none"
            />
          </div>

          {filteredBanks.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-[#DAD6CE] bg-[#F7F5F0] p-4 text-center text-xs font-medium text-[#5B6170]">
              {t('dd_search_no_results')}
            </p>
          ) : (
            <div className="grid max-h-80 grid-cols-1 gap-2.5 overflow-y-auto pr-1 sm:grid-cols-2">
              {filteredBanks.map((bank) => {
                const isSelected = bank.bankBin === props.selectedBankBin;
                return (
                  <button
                    key={bank.bankBin}
                    type="button"
                    onClick={() => {
                      props.onSelectBank(bank);
                    }}
                    className={`flex cursor-pointer items-center gap-3 rounded-2xl border p-3.5 text-left transition-all ${
                      isSelected
                        ? 'border-[#0E7C6B] bg-[#E2F1EE] ring-1 ring-[#0E7C6B]'
                        : 'border-[#DAD6CE] bg-white hover:bg-[#F7F5F0]'
                    }`}
                  >
                    <BankLogoAvatar shortName={bank.shortName} logoUrl={bank.logoUrl} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-sm font-extrabold text-[#1C1F26]">
                          {bank.shortName}
                        </span>
                        {bank.isTestFixture && (
                          <Badge variant="warning">{t('dd_test_badge')}</Badge>
                        )}
                      </div>
                      <p className="truncate text-xs font-medium text-[#5B6170]">{bank.bankName}</p>
                      <p className="mt-0.5 font-mono text-[11px] font-semibold text-[#0E7C6B]">
                        {t('dd_bank_bin_label', { bin: bank.bankBin })}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

/**
 * Step 2: Phone number, optional account holder name, and mandate consent form.
 *
 * @param props - Selected bank item, submission loading state, and valid submit callback.
 * @returns Validated React Hook Form for `POST /subscriptions/direct-debit/authorize`.
 */
const MandateConfirmFormStep = (props: {
  selectedBank: DirectDebitBankItemDto;
  isSubmitting: boolean;
  onChangeBank: () => void;
  onValidSubmit: (values: DirectDebitAuthorizeFormValues) => void;
}) => {
  const t = useTranslations('Billing');

  const form = useForm<DirectDebitAuthorizeFormValues>({
    resolver: zodResolver(DirectDebitAuthorizeValidation),
    defaultValues: {
      bankBin: props.selectedBank.bankBin,
      phone: '',
      accountHolderName: '',
      consent: false,
    },
  });

  return (
    <form
      id={DIRECT_DEBIT_FORM_ID}
      onSubmit={form.handleSubmit(props.onValidSubmit)}
      noValidate
      className="flex flex-col gap-4"
    >
      <input type="hidden" {...form.register('bankBin')} />

      <div className="flex items-center justify-between gap-3 rounded-2xl border border-[#DAD6CE] bg-[#F7F5F0] p-3.5">
        <div className="flex min-w-0 items-center gap-3">
          <BankLogoAvatar
            shortName={props.selectedBank.shortName}
            logoUrl={props.selectedBank.logoUrl}
          />
          <div className="min-w-0">
            <p className="text-sm font-extrabold text-[#1C1F26]">{props.selectedBank.shortName}</p>
            <p className="truncate text-xs font-medium text-[#5B6170]">
              {props.selectedBank.bankName}
            </p>
            <p className="font-mono text-[11px] font-semibold text-[#0E7C6B]">
              {t('dd_bank_bin_label', { bin: props.selectedBank.bankBin })}
            </p>
          </div>
        </div>

        <Button
          variant="ghost"
          size="sm"
          disabled={props.isSubmitting}
          onClick={props.onChangeBank}
        >
          {t('dd_change_bank_btn')}
        </Button>
      </div>

      <div>
        <label htmlFor="dd-phone-input" className="mb-1.5 block text-xs font-bold text-[#1C1F26]">
          {t('dd_phone_label')} <span className="text-[#C2321F]">*</span>
        </label>
        <input
          id="dd-phone-input"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          placeholder={t('dd_phone_placeholder')}
          disabled={props.isSubmitting}
          {...form.register('phone')}
          className="h-11 w-full rounded-xl border border-[#C9C5BD] bg-white px-3.5 text-sm font-medium text-[#1C1F26] placeholder-[#A9AEB8] outline-none focus:border-[#0E7C6B]"
        />
        {form.formState.errors.phone?.message && (
          <p className="mt-1 text-xs font-semibold text-[#C2321F]" role="alert">
            {form.formState.errors.phone.message}
          </p>
        )}
      </div>

      <div>
        <label
          htmlFor="dd-account-holder-input"
          className="mb-1.5 block text-xs font-bold text-[#1C1F26]"
        >
          {t('dd_account_holder_label')}
        </label>
        <input
          id="dd-account-holder-input"
          type="text"
          placeholder={t('dd_account_holder_placeholder')}
          disabled={props.isSubmitting}
          {...form.register('accountHolderName')}
          className="h-11 w-full rounded-xl border border-[#C9C5BD] bg-white px-3.5 text-sm font-medium text-[#1C1F26] placeholder-[#A9AEB8] outline-none focus:border-[#0E7C6B]"
        />
        {form.formState.errors.accountHolderName?.message && (
          <p className="mt-1 text-xs font-semibold text-[#C2321F]" role="alert">
            {form.formState.errors.accountHolderName.message}
          </p>
        )}
      </div>

      <div className="rounded-2xl border border-[#E2DED6] bg-[#FBF0D9]/55 p-3.5">
        <label htmlFor="dd-consent-checkbox" className="flex cursor-pointer items-start gap-2.5">
          <input
            id="dd-consent-checkbox"
            type="checkbox"
            disabled={props.isSubmitting}
            {...form.register('consent')}
            className="mt-0.5 h-4 w-4 shrink-0 accent-[#0E7C6B]"
          />
          <span className="text-xs leading-relaxed font-semibold text-[#1C1F26]">
            {t('dd_consent_checkbox')}
          </span>
        </label>
        {form.formState.errors.consent?.message && (
          <p className="mt-1.5 text-xs font-semibold text-[#C2321F]" role="alert">
            {form.formState.errors.consent.message}
          </p>
        )}
      </div>
    </form>
  );
};

/**
 * Consolidates live mandate fields from the latest status check with authorization response fallbacks.
 *
 * @param authResult - Initial mandate authorization response.
 * @param mandateStatus - Latest reconciled mandate status from Redux, if any.
 * @returns Effective status, URL, masked phone, confirmation state, and reconciliation warning.
 */
const resolveSyncedMandateFields = (
  authResult: AuthorizeDirectDebitMandateResponseDto,
  mandateStatus: DirectDebitMandateStatusResponseDto | null,
) => {
  const syncedMandate = mandateStatus?.mandateId === authResult.mandateId ? mandateStatus : null;

  return {
    effectiveStatus: syncedMandate?.status ?? authResult.status,
    effectiveAuthUrl: syncedMandate?.authorizationUrl ?? authResult.authorizationUrl,
    maskedPhone: syncedMandate?.maskedPhone ?? authResult.maskedPhone,
    effectiveConfirmationState:
      syncedMandate?.chargeConfirmationState ?? authResult.chargeConfirmationState,
    reconciliationError: syncedMandate?.lastReconciliationError ?? null,
  };
};

/**
 * Step 3: Mandate authorization result & real-time Tingee status verification view.
 *
 * @param props - Created mandate response, latest polled status, and refresh/close callbacks.
 * @returns Active confirmation or pending bank-verification instructions.
 */
const MandateVerifyStep = (props: {
  authResult: AuthorizeDirectDebitMandateResponseDto;
  mandateStatus: DirectDebitMandateStatusResponseDto | null;
  isRefreshing: boolean;
  onRefreshStatus: (query: DirectDebitMandateStatusQueryDto) => void;
  onDone: () => void;
}) => {
  const t = useTranslations('Billing');
  const fields = resolveSyncedMandateFields(props.authResult, props.mandateStatus);
  const isActive = fields.effectiveStatus === 'ACTIVE';
  const isPending = fields.effectiveStatus === 'PENDING';

  const confirmationNote = resolveChargeConfirmationText(fields.effectiveConfirmationState, {
    awaiting: t('dd_confirm_state_awaiting'),
    providerManaged: t('dd_confirm_state_provider'),
    confirmedCycle: t('dd_confirm_state_cycle'),
    notApplicable: t('dd_confirm_state_na'),
  });

  const handleRefreshNow = () => {
    props.onRefreshStatus({
      mandateId: props.authResult.mandateId,
      providerRequestId: props.authResult.providerRequestId,
      refreshFromProvider: 'true',
    });
  };

  return (
    <div className="flex flex-col gap-4">
      {isPending && <MandatePendingPoller onPoll={handleRefreshNow} />}

      <div className="flex items-start gap-3.5 rounded-2xl border border-[#DAD6CE] bg-[#F7F5F0] p-4">
        <span
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
            isActive ? 'bg-[#0E7C6B] text-white' : 'bg-[#FBF0D9] text-[#7A5300]'
          }`}
        >
          {isActive ? <CheckIcon size={18} /> : <AppIcon name="clock" size={18} />}
        </span>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-sm font-extrabold text-[#1C1F26]">
              {props.authResult.bankName}
            </span>
            <Badge variant={isActive ? 'success' : 'warning'}>{fields.effectiveStatus}</Badge>
          </div>
          <p className="mt-1 text-xs font-semibold text-[#5B6170]">
            {t('dd_mandate_meta_line', {
              phone: fields.maskedPhone,
              bin: props.authResult.bankBin,
            })}
          </p>
          <p className="mt-1 text-xs leading-relaxed font-medium text-[#5B6170]">
            {confirmationNote}
          </p>
        </div>
      </div>

      {isPending && fields.effectiveAuthUrl && (
        <div className="flex flex-col gap-2.5 rounded-2xl border border-[#0E7C6B]/35 bg-[#E2F1EE]/65 p-4">
          <p className="text-xs leading-relaxed font-semibold text-[#1C1F26]">
            {t('dd_open_auth_url_hint')}
          </p>
          <a
            href={fields.effectiveAuthUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-10 items-center justify-center gap-2 self-start rounded-full bg-[#0E7C6B] px-5 text-xs font-bold text-white transition-colors hover:bg-[#0A5F52]"
          >
            <AppIcon name="link" size={15} />
            <span>{t('dd_open_auth_url_btn')}</span>
          </a>
        </div>
      )}

      {fields.reconciliationError && (
        <InlineAlert
          variant="warning"
          title={t('dd_reconcile_note_title')}
          message={fields.reconciliationError}
        />
      )}

      <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
        {!isActive && (
          <Button
            variant="secondary"
            size="md"
            isLoading={props.isRefreshing}
            leftIcon={<AppIcon name="refresh" size={16} />}
            onClick={handleRefreshNow}
          >
            {t('dd_refresh_status_btn')}
          </Button>
        )}

        <Button variant="primary" size="md" onClick={props.onDone}>
          {isActive ? t('dd_done_proceed_btn') : t('dd_close_waiting_btn')}
        </Button>
      </div>
    </div>
  );
};

/**
 * Builds a verification view model from either a freshly created authorization result
 * or a reloaded `PENDING`/`ACTIVE` mandate when returning from Tingee bank redirect.
 *
 * @param authResult - Newly submitted authorization response from Redux, if present.
 * @param mandateStatus - Current reconciled mandate status from `GET /subscriptions/direct-debit/status`.
 * @param preferVerifyFromMandate - Whether the modal was opened via redirect query params.
 * @returns Normalized authorization summary for `MandateVerifyStep`, or `null`.
 */
const resolveEffectiveVerifyResult = (
  authResult: AuthorizeDirectDebitMandateResponseDto | null,
  mandateStatus: DirectDebitMandateStatusResponseDto | null,
  preferVerifyFromMandate: boolean,
): AuthorizeDirectDebitMandateResponseDto | null => {
  if (authResult !== null) {
    return authResult;
  }
  if (
    !preferVerifyFromMandate ||
    !mandateStatus?.hasMandate ||
    !mandateStatus.mandateId ||
    mandateStatus.status === 'NONE'
  ) {
    return null;
  }
  return {
    mandateId: mandateStatus.mandateId,
    provider: 'TINGEE',
    providerRequestId: mandateStatus.providerRequestId ?? '',
    status: mandateStatus.status,
    bankBin: mandateStatus.bankBin ?? '',
    bankCode: mandateStatus.bankCode ?? '',
    bankName: mandateStatus.bankName ?? mandateStatus.bankCode ?? 'Tingee Direct Debit',
    maskedPhone: mandateStatus.maskedPhone ?? '******',
    maskedAccount: mandateStatus.maskedAccount,
    authorizationUrl: mandateStatus.authorizationUrl,
    requiresAccountConfirmationPerCharge: mandateStatus.requiresAccountConfirmationPerCharge,
    chargeConfirmationState: mandateStatus.chargeConfirmationState,
    requiresReconciliation: mandateStatus.requiresReconciliation,
    createdAt: mandateStatus.updatedAt ?? new Date().toISOString(),
    expiresAt: mandateStatus.expiresAt ?? '',
    replayed: false,
  };
};

/**
 * Renders the active step body inside `DirectDebitAuthorizeModal` without nested ternaries.
 *
 * @param props - Current modal step, bank selection, mandate state, and step handlers.
 * @returns Active step content element.
 */
const DirectDebitModalBody = (props: {
  step: 'select-bank' | 'confirm';
  selectedBankBin: string;
  searchQuery: string;
  selectedBank: DirectDebitBankItemDto | null;
  supportedBanks: DirectDebitSupportedBanksResponseDto | null;
  mandateStatus: DirectDebitMandateStatusResponseDto | null;
  effectiveAuthResult: AuthorizeDirectDebitMandateResponseDto | null;
  isLoading: boolean;
  onSearchChange: (query: string) => void;
  onSelectBank: (bank: DirectDebitBankItemDto) => void;
  onReloadBanks: () => void;
  onBackToBanks: () => void;
  onConfirmSubmit: (values: DirectDebitAuthorizeFormValues) => void;
  onRefreshStatus: (query: DirectDebitMandateStatusQueryDto) => void;
  onClose: () => void;
}) => {
  if (props.effectiveAuthResult) {
    return (
      <MandateVerifyStep
        authResult={props.effectiveAuthResult}
        mandateStatus={props.mandateStatus}
        isRefreshing={props.isLoading}
        onRefreshStatus={props.onRefreshStatus}
        onDone={props.onClose}
      />
    );
  }

  if (props.step === 'confirm' && props.selectedBank) {
    return (
      <MandateConfirmFormStep
        key={props.selectedBank.bankBin}
        selectedBank={props.selectedBank}
        isSubmitting={props.isLoading}
        onChangeBank={props.onBackToBanks}
        onValidSubmit={props.onConfirmSubmit}
      />
    );
  }

  return (
    <BankSelectStep
      supportedBanks={props.supportedBanks}
      selectedBankBin={props.selectedBankBin}
      searchQuery={props.searchQuery}
      onSearchChange={props.onSearchChange}
      onSelectBank={props.onSelectBank}
      onReloadBanks={props.onReloadBanks}
    />
  );
};

/**
 * Renders the 2-step Tingee Direct Debit bank authorization modal on `/thanh-toan`.
 *
 * @param props - Modal open state, supported bank list, mandate state, and action callbacks.
 * @returns Accessible multi-step `Modal` with `onBack` navigation.
 */
export const DirectDebitAuthorizeModal = (props: {
  isOpen: boolean;
  planCode: string;
  idempotencyKey: string;
  initialVerifyFromMandate?: boolean;
  supportedBanks: DirectDebitSupportedBanksResponseDto | null;
  mandateStatus: DirectDebitMandateStatusResponseDto | null;
  authResult: AuthorizeDirectDebitMandateResponseDto | null;
  directDebitStatus: 'idle' | 'loading' | 'succeeded' | 'failed';
  errorCode: string | null;
  errorMessage: string | null;
  onClose: () => void;
  onDismissError: () => void;
  onReloadBanks: () => void;
  onSubmitAuthorize: (payload: AuthorizeDirectDebitMandateRequestDto) => void;
  onRefreshStatus: (query: DirectDebitMandateStatusQueryDto) => void;
}) => {
  const t = useTranslations('Billing');
  const [step, setStep] = useState<'select-bank' | 'confirm'>('select-bank');
  const [selectedBankBin, setSelectedBankBin] = useState('');
  const [bankSearchQuery, setBankSearchQuery] = useState('');

  const banks = props.supportedBanks?.banks ?? [];
  const selectedBank = banks.find((bank) => bank.bankBin === selectedBankBin) ?? null;
  const isLoading = props.directDebitStatus === 'loading';
  const effectiveAuthResult = resolveEffectiveVerifyResult(
    props.authResult,
    props.mandateStatus,
    Boolean(props.initialVerifyFromMandate),
  );
  const isVerifyMode = effectiveAuthResult !== null;

  const handleCloseModal = () => {
    setStep('select-bank');
    setSelectedBankBin('');
    setBankSearchQuery('');
    props.onClose();
  };

  const handleSelectBank = (bank: DirectDebitBankItemDto) => {
    props.onDismissError();
    setSelectedBankBin(bank.bankBin);
    setStep('confirm');
  };

  const handleBackToBanks = () => {
    props.onDismissError();
    setStep('select-bank');
  };

  const handleConfirmSubmit = (values: DirectDebitAuthorizeFormValues) => {
    const origin = typeof window === 'undefined' ? '' : window.location.origin;
    const returnUrl = `${origin}/thanh-toan?planCode=${encodeURIComponent(props.planCode)}`;
    const cleanHolder = values.accountHolderName?.trim();

    props.onSubmitAuthorize({
      bankBin: values.bankBin,
      phone: values.phone.trim(),
      returnUrl,
      accountHolderName: cleanHolder && cleanHolder.length > 0 ? cleanHolder : undefined,
      idempotencyKey: props.idempotencyKey,
    });
  };

  let modalTitle = t('dd_modal_title_select');
  let modalSubtitle = t('dd_modal_subtitle_select');
  if (isVerifyMode) {
    modalTitle = t('dd_modal_title_verify');
    modalSubtitle = t('dd_modal_subtitle_verify');
  } else if (step === 'confirm' && selectedBank) {
    modalTitle = t('dd_modal_title_confirm');
    modalSubtitle = t('dd_modal_subtitle_confirm', { bankName: selectedBank.shortName });
  }

  const showConfirmFooter = !isVerifyMode && step === 'confirm' && selectedBank !== null;
  const modalFooter = showConfirmFooter ? (
    <div className="flex flex-wrap items-center justify-end gap-2.5">
      <Button variant="secondary" size="md" disabled={isLoading} onClick={handleCloseModal}>
        {t('modal_cancel_btn')}
      </Button>
      <Button
        type="button"
        variant="primary"
        size="md"
        isLoading={isLoading}
        loadingText={t('btn_processing')}
        onClick={() => {
          const formElement = document.querySelector<HTMLFormElement>(`#${DIRECT_DEBIT_FORM_ID}`);
          formElement?.requestSubmit();
        }}
      >
        {t('dd_submit_authorize_btn')}
      </Button>
    </div>
  ) : null;

  return (
    <Modal
      isOpen={props.isOpen}
      onClose={handleCloseModal}
      onBack={!isVerifyMode && step === 'confirm' ? handleBackToBanks : undefined}
      backLabel={t('dd_back_to_banks')}
      size="lg"
      title={modalTitle}
      subtitle={modalSubtitle}
      footer={modalFooter}
    >
      <div className="flex flex-col gap-4">
        <DirectDebitErrorBanner
          errorCode={props.errorCode}
          errorMessage={props.errorMessage}
          onDismiss={props.onDismissError}
          onUseExistingMandate={() => {
            props.onRefreshStatus({ refreshFromProvider: 'true' });
            handleCloseModal();
          }}
        />

        <DirectDebitModalBody
          step={step}
          selectedBankBin={selectedBankBin}
          searchQuery={bankSearchQuery}
          selectedBank={selectedBank}
          supportedBanks={props.supportedBanks}
          mandateStatus={props.mandateStatus}
          effectiveAuthResult={effectiveAuthResult}
          isLoading={isLoading}
          onSearchChange={setBankSearchQuery}
          onSelectBank={handleSelectBank}
          onReloadBanks={props.onReloadBanks}
          onBackToBanks={handleBackToBanks}
          onConfirmSubmit={handleConfirmSubmit}
          onRefreshStatus={props.onRefreshStatus}
          onClose={handleCloseModal}
        />
      </div>
    </Modal>
  );
};
