'use client';

/**
 * Màn hình Quản lý Tài khoản Ngân hàng Thụ hưởng (`WithdrawalBankAccountsStep`) bên trong `CoinWithdrawalModal`:
 * - `mode="list"`: Hiển thị hạn mức tài khoản đang hoạt động (`activeCount / maxAllowedActiveAccounts`),
 *   bộ lọc `includeDisabled`, trạng thái xác minh (`VERIFIED` / `PENDING_PROVIDER` / `UNVERIFIED` / `FAILED`),
 *   xác nhận gỡ tài khoản 2 bước (`DELETE /wallet/bank-accounts/:id`) và nút chuyển sang thêm mới.
 * - `mode="form"`: Biểu mẫu thêm ngân hàng (`POST /wallet/bank-accounts` với `onBack`), tích hợp chọn nhanh
 *   ngân hàng Napas Việt Nam phổ biến và bảo toàn tuyệt đối số `0` đầu của chuỗi `bankBin` & `accountNumber`.
 */

import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { AppIcon } from '@/components/icons';
import { Badge, Button, EmptyState, Toast } from '@/components/ui';
import type {
  BankAccountItemDto,
  BankVerificationStatus,
  CreateBankAccountInput,
  DeleteBankAccountInput,
  LookupBankAccountInput,
  LookupBankAccountResponseDto,
  VerifyBankAccountResponseDto,
  WithdrawalErrorCode,
} from '@/features/wallet/types/withdrawal.types';
import type {
  AddBankAccountFormValues,
  PopularVietnamBankOption,
} from '@/validations/WithdrawalValidation';
import {
  AddBankAccountValidation,
  normalizeBankAccountHolderName,
  POPULAR_VIETNAM_BANKS,
} from '@/validations/WithdrawalValidation';

/**
 * Maps a `BankVerificationStatus` to a UI Kit `Badge` variant.
 *
 * @param status - Provider verification status of the bank account.
 * @returns Matching `Badge` variant.
 */
export const resolveBankVerificationBadgeVariant = (status: BankVerificationStatus) => {
  if (status === 'VERIFIED') {
    return 'success';
  }
  if (status === 'PENDING_PROVIDER') {
    return 'warning';
  }
  if (status === 'FAILED') {
    return 'error';
  }
  return 'neutral';
};

/**
 * Resolves the effective bank BIN string from dual-cased backend fields (`bankBin` or `bankBIN`).
 *
 * @param item - Bank account record or snapshot fields.
 * @returns Trimmed bank BIN string preserving leading zeros.
 */
export const resolveBankBinDisplay = (item: { bankBin?: string; bankBIN?: string }): string => {
  const candidate = item.bankBin ?? item.bankBIN ?? '';
  return candidate.length > 0 ? candidate : '—';
};

/**
 * Renders a compact rounded monogram avatar derived from the bank's name.
 *
 * @param props - Bank display name and active flag.
 * @returns Rounded monogram badge element.
 */
export const BankMonogramBadge = (props: { bankName: string; isDisabled?: boolean }) => {
  const letters =
    props.bankName
      .trim()
      .split(/\s+/u)
      .slice(0, 2)
      .map((word) => word.slice(0, 2))
      .join('')
      .slice(0, 4)
      .toUpperCase() || 'BANK';

  return (
    <span
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border text-[11px] font-extrabold ${
        props.isDisabled
          ? 'border-[#E2DED6] bg-[#EFECE6] text-[#5B6170]'
          : 'border-[#B5DAC3] bg-[#E2F1EE] text-[#0E7C6B]'
      }`}
    >
      {letters}
    </span>
  );
};

/**
 * Renders a single beneficiary bank account card with verification status, provider verify action,
 * and 2-step delete confirmation.
 *
 * @param props - Bank account DTO, verification/deletion state, and action callbacks.
 * @returns Bank account list item card.
 */
const BankAccountListCard = (props: {
  item: BankAccountItemDto;
  isConfirmingDelete: boolean;
  isDeleting: boolean;
  isVerifying: boolean;
  isAnyVerifying: boolean;
  onVerifyBank?: (id: string) => void;
  onRequestDelete: (id: string) => void;
  onCancelDelete: () => void;
  onConfirmDelete: (input: DeleteBankAccountInput) => void;
}) => {
  const t = useTranslations('Wallet');
  const isDisabled = props.item.status === 'DISABLED';
  const binText = resolveBankBinDisplay(props.item);
  const canVerify =
    !isDisabled && props.onVerifyBank !== undefined && props.item.verificationStatus !== 'VERIFIED';
  const isFailedVerification = props.item.verificationStatus === 'FAILED';

  const resolveVerificationLabel = (status: BankVerificationStatus): string => {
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
    <div
      className={`rounded-3xl border p-4 transition-all ${
        isDisabled ? 'border-[#E2DED6] bg-[#FAF8F4] opacity-75' : 'border-[#E2DED6] bg-white'
      }`}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <BankMonogramBadge bankName={props.item.bankName} isDisabled={isDisabled} />

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h4 className="text-sm font-extrabold text-[#1C1F26] sm:text-base">
                {props.item.bankName}
              </h4>
              <Badge variant={resolveBankVerificationBadgeVariant(props.item.verificationStatus)}>
                {resolveVerificationLabel(props.item.verificationStatus)}
              </Badge>
              {isDisabled && <Badge variant="neutral">{t('wd_bank_status_disabled')}</Badge>}
            </div>

            <p className="mt-1 font-mono text-sm font-bold tracking-wider text-[#1C1F26]">
              {props.item.maskedAccount}
            </p>
            <p className="mt-0.5 text-xs font-semibold text-[#5B6170]">
              {props.item.accountName} · {t('wd_bank_bin_badge', { bin: binText })}
            </p>
          </div>
        </div>

        {!props.isConfirmingDelete && (
          <div className="flex flex-wrap items-center gap-1.5">
            {canVerify && (
              <Button
                variant="secondary"
                size="sm"
                disabled={props.isDeleting || (props.isAnyVerifying && !props.isVerifying)}
                isLoading={props.isVerifying}
                loadingText={t('wd_bank_verifying_loading')}
                leftIcon={<AppIcon name={isFailedVerification ? 'refresh' : 'check'} size={15} />}
                onClick={() => {
                  props.onVerifyBank?.(props.item.id);
                }}
              >
                {isFailedVerification ? t('wd_bank_reverify_btn') : t('wd_bank_verify_btn')}
              </Button>
            )}

            <Button
              variant={isDisabled ? 'danger' : 'ghost'}
              size="sm"
              disabled={props.isVerifying}
              leftIcon={<AppIcon name="trash" size={15} />}
              onClick={() => {
                props.onRequestDelete(props.item.id);
              }}
            >
              {isDisabled ? t('wd_bank_permanent_delete_btn') : t('wd_bank_remove_btn')}
            </Button>
          </div>
        )}
      </div>

      {props.isConfirmingDelete && (
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[#F2C6BD] bg-[#FCE8E2]/65 px-3.5 py-2.5">
          <span className="text-xs font-semibold text-[#C2321F]">
            {isDisabled
              ? t('wd_bank_confirm_permanent_delete_prompt')
              : t('wd_bank_confirm_remove_prompt')}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={props.isDeleting}
              onClick={props.onCancelDelete}
            >
              {t('wd_bank_cancel_remove_btn')}
            </Button>
            {!isDisabled && (
              <Button
                variant="secondary"
                size="sm"
                isLoading={props.isDeleting}
                loadingText={t('wd_bank_removing_loading')}
                onClick={() => {
                  props.onConfirmDelete({ id: props.item.id });
                }}
              >
                {t('wd_bank_confirm_remove_btn')}
              </Button>
            )}
            <Button
              variant="danger"
              size="sm"
              isLoading={props.isDeleting}
              loadingText={t('wd_bank_removing_loading')}
              onClick={() => {
                props.onConfirmDelete({ id: props.item.id, permanent: true });
              }}
            >
              {t('wd_bank_confirm_permanent_delete_btn')}
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

/**
 * Maps bank account creation error codes to localized feedback copy.
 *
 * @param options - Translation function, raw error message, and structured error code.
 * @returns Localized error string, or `null` when no error is active.
 */
const resolveBankMutationErrorText = (options: {
  t: ReturnType<typeof useTranslations<'Wallet'>>;
  mutationError: string | null;
  mutationErrorCode: WithdrawalErrorCode | null;
}): string | null => {
  if (!options.mutationError && !options.mutationErrorCode) {
    return null;
  }
  if (
    options.mutationErrorCode === 'MAX_ACTIVE_BANK_ACCOUNTS_EXCEEDED' ||
    options.mutationErrorCode === 'BANK_ACCOUNT_LIMIT_EXCEEDED'
  ) {
    return options.t('wd_err_bank_max_exceeded');
  }
  if (options.mutationErrorCode === 'DUPLICATE_BANK_ACCOUNT') {
    return options.t('wd_err_bank_duplicate');
  }
  if (options.mutationErrorCode === 'UNSUPPORTED_USER_BANK_BIN') {
    return options.t('wd_err_bank_unsupported_bin');
  }
  if (options.mutationErrorCode === 'INVALID_BANK_BIN') {
    return options.t('wd_err_bank_invalid_bin');
  }
  return options.mutationError ?? options.t('wd_err_bank_generic');
};

/**
 * Renders the searchable Vietnam bank preset picker inside `BankAccountCreateForm`.
 *
 * @param props - Bank options, search query, active selection flags, and callbacks.
 * @returns Preset bank selection panel.
 */
const BankPresetPickerSection = (props: {
  bankOptions: readonly PopularVietnamBankOption[];
  bankSearch: string;
  customBankMode: boolean;
  watchedBankBin: string;
  isMutating: boolean;
  onChangeSearch: (value: string) => void;
  onPickPresetBank: (bank: PopularVietnamBankOption) => void;
  onEnableCustomBank: () => void;
}) => {
  const t = useTranslations('Wallet');
  const trimmedSearch = props.bankSearch.trim().toLowerCase();
  const filteredBankOptions =
    trimmedSearch.length === 0
      ? props.bankOptions
      : props.bankOptions.filter(
          (bank) =>
            bank.shortName.toLowerCase().includes(trimmedSearch) ||
            bank.bankName.toLowerCase().includes(trimmedSearch) ||
            bank.bankBin.includes(trimmedSearch),
        );

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-bold text-[#1C1F26]">{t('wd_bank_preset_label')}</p>
        {props.bankOptions.length > 10 && (
          <input
            type="text"
            value={props.bankSearch}
            onChange={(event) => {
              props.onChangeSearch(event.target.value);
            }}
            placeholder={t('wd_bank_search_placeholder')}
            aria-label={t('wd_bank_search_placeholder')}
            className="h-8 w-48 rounded-full border border-[#DAD6CE] bg-white px-3 text-xs font-medium text-[#1C1F26] placeholder-[#9A9FA8] outline-none focus:border-[#0E7C6B]"
          />
        )}
      </div>
      <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto rounded-2xl border border-[#E2DED6] bg-[#FAF8F4] p-2.5">
        {filteredBankOptions.map((bank) => {
          const isSelected = !props.customBankMode && props.watchedBankBin === bank.bankBin;
          return (
            <button
              key={bank.bankBin}
              type="button"
              disabled={props.isMutating}
              onClick={() => {
                props.onPickPresetBank(bank);
              }}
              className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${
                isSelected
                  ? 'bg-[#0E7C6B] text-white'
                  : 'border border-[#DAD6CE] bg-white text-[#1C1F26] hover:bg-[#EFECE6]'
              }`}
            >
              {bank.shortName}
            </button>
          );
        })}

        <button
          type="button"
          disabled={props.isMutating}
          onClick={props.onEnableCustomBank}
          className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${
            props.customBankMode
              ? 'bg-[#1C1F26] text-white'
              : 'border border-dashed border-[#9A958C] bg-white text-[#5B6170] hover:bg-[#EFECE6]'
          }`}
        >
          {t('wd_bank_other_option')}
        </button>
      </div>
    </div>
  );
};

/**
 * Renders VietQR account lookup status feedback beneath the account number field.
 *
 * @param props - Lookup result DTO and error string.
 * @returns Lookup status message or `null`.
 */
const BankLookupFeedback = (props: {
  bankLookupResult?: LookupBankAccountResponseDto | null;
  bankLookupError?: string | null;
}) => {
  const t = useTranslations('Wallet');

  return (
    <>
      {props.bankLookupResult?.found && props.bankLookupResult.accountName && (
        <p className="mt-1.5 text-xs font-semibold text-[#0E7C6B]">
          {t('wd_bank_lookup_found', { name: props.bankLookupResult.accountName })}
        </p>
      )}
      {props.bankLookupResult && !props.bankLookupResult.found && (
        <output className="mt-1.5 block text-xs font-semibold text-[#7A5300]">
          {props.bankLookupResult.message ?? t('wd_bank_lookup_not_found')}
        </output>
      )}
      {props.bankLookupError && (
        <p className="mt-1.5 text-xs font-semibold text-[#C2321F]" role="alert">
          {props.bankLookupError}
        </p>
      )}
    </>
  );
};

const canLookupBankAccount = (options: {
  hasLookupHandler: boolean;
  bankBin: string | undefined;
  accountNumber: string | undefined;
  isMutating: boolean;
  isLookingUpBank: boolean | undefined;
}): boolean =>
  options.hasLookupHandler &&
  /^\d{6,12}$/u.test((options.bankBin ?? '').trim()) &&
  (options.accountNumber ?? '').trim().length >= 4 &&
  !options.isMutating &&
  !options.isLookingUpBank;

/**
 * Renders the Add Beneficiary Bank Account form (`POST /wallet/bank-accounts`) with supported or popular Vietnam bank presets.
 *
 * @param props - Bank options, mutation state, error codes, and form submit handler.
 * @returns Validated bank registration form preserving leading zeros in `bankBin` & `accountNumber`.
 */
const BankAccountCreateForm = (props: {
  bankOptions: readonly PopularVietnamBankOption[];
  isMutating: boolean;
  mutationError: string | null;
  mutationErrorCode: WithdrawalErrorCode | null;
  isLookingUpBank?: boolean;
  bankLookupResult?: LookupBankAccountResponseDto | null;
  bankLookupError?: string | null;
  onLookupBankAccount?: (
    input: LookupBankAccountInput,
  ) => Promise<LookupBankAccountResponseDto | null>;
  onClearBankLookup?: () => void;
  onDismissError: () => void;
  onSubmitAddBank: (input: CreateBankAccountInput) => void;
}) => {
  const t = useTranslations('Wallet');
  const [customBankMode, setCustomBankMode] = useState(false);
  const [bankSearch, setBankSearch] = useState('');

  const form = useForm<AddBankAccountFormValues>({
    resolver: zodResolver(AddBankAccountValidation),
    defaultValues: {
      bankBin: props.bankOptions[0]?.bankBin ?? '',
      bankName: props.bankOptions[0]?.bankName ?? '',
      accountNumber: '',
      accountName: '',
    },
  });

  const watchedBankBin = form.watch('bankBin');
  const watchedAccountNumber = form.watch('accountNumber');
  const accountNameField = form.register('accountName');
  const bankBinField = form.register('bankBin');
  const accountNumberField = form.register('accountNumber');

  const canLookup = canLookupBankAccount({
    hasLookupHandler: props.onLookupBankAccount !== undefined,
    bankBin: watchedBankBin,
    accountNumber: watchedAccountNumber,
    isMutating: props.isMutating,
    isLookingUpBank: props.isLookingUpBank,
  });

  const handlePickPresetBank = (bank: PopularVietnamBankOption) => {
    setCustomBankMode(false);
    form.setValue('bankBin', bank.bankBin, { shouldValidate: true });
    form.setValue('bankName', bank.bankName, { shouldValidate: true });
    props.onClearBankLookup?.();
  };

  const handleEnableCustomBank = () => {
    setCustomBankMode(true);
    form.setValue('bankBin', '', { shouldValidate: false });
    form.setValue('bankName', '', { shouldValidate: false });
    props.onClearBankLookup?.();
  };

  const handleLookupAccountHolder = async () => {
    if (!props.onLookupBankAccount || !canLookup) {
      return;
    }
    const result = await props.onLookupBankAccount({
      bankBin: watchedBankBin.trim(),
      accountNumber: watchedAccountNumber.trim(),
    });
    if (result?.found && result.accountName) {
      const normalized = normalizeBankAccountHolderName(result.accountName);
      if (normalized.length > 0) {
        form.setValue('accountName', normalized, { shouldValidate: true });
      }
    }
  };

  const errorText = resolveBankMutationErrorText({
    t,
    mutationError: props.mutationError,
    mutationErrorCode: props.mutationErrorCode,
  });

  const handleValidSubmit = (values: AddBankAccountFormValues) => {
    props.onSubmitAddBank({
      bankBin: values.bankBin,
      bankName: values.bankName,
      accountName: values.accountName,
      accountNumber: values.accountNumber,
    });
  };

  return (
    <form
      onSubmit={form.handleSubmit(handleValidSubmit)}
      noValidate
      className="flex flex-col gap-4"
    >
      <Toast
        isOpen={Boolean(errorText)}
        variant="error"
        title={t('wd_bank_err_title')}
        message={errorText ?? ''}
        onClose={props.onDismissError}
      />

      <BankPresetPickerSection
        bankOptions={props.bankOptions}
        bankSearch={bankSearch}
        customBankMode={customBankMode}
        watchedBankBin={watchedBankBin}
        isMutating={props.isMutating}
        onChangeSearch={setBankSearch}
        onPickPresetBank={handlePickPresetBank}
        onEnableCustomBank={handleEnableCustomBank}
      />

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <div>
          <label htmlFor="wd-bank-bin" className="mb-1.5 block text-xs font-bold text-[#1C1F26]">
            {t('wd_bank_bin_input_label')} <span className="text-[#C2321F]">*</span>
          </label>
          <input
            id="wd-bank-bin"
            type="text"
            inputMode="numeric"
            placeholder="970436"
            disabled={props.isMutating}
            {...bankBinField}
            onChange={(event) => {
              void bankBinField.onChange(event);
              props.onClearBankLookup?.();
            }}
            className="h-11 w-full rounded-xl border border-[#C9C5BD] bg-white px-3.5 font-mono text-sm font-semibold text-[#1C1F26] placeholder-[#A9AEB8] outline-none focus:border-[#0E7C6B]"
          />
          {form.formState.errors.bankBin?.message && (
            <p className="mt-1 text-xs font-semibold text-[#C2321F]" role="alert">
              {form.formState.errors.bankBin.message}
            </p>
          )}
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="wd-bank-name" className="mb-1.5 block text-xs font-bold text-[#1C1F26]">
            {t('wd_bank_name_input_label')} <span className="text-[#C2321F]">*</span>
          </label>
          <input
            id="wd-bank-name"
            type="text"
            placeholder={t('wd_bank_name_placeholder')}
            disabled={props.isMutating}
            {...form.register('bankName')}
            className="h-11 w-full rounded-xl border border-[#C9C5BD] bg-white px-3.5 text-sm font-medium text-[#1C1F26] placeholder-[#A9AEB8] outline-none focus:border-[#0E7C6B]"
          />
          {form.formState.errors.bankName?.message && (
            <p className="mt-1 text-xs font-semibold text-[#C2321F]" role="alert">
              {form.formState.errors.bankName.message}
            </p>
          )}
        </div>
      </div>

      <div>
        <label
          htmlFor="wd-account-number"
          className="mb-1.5 block text-xs font-bold text-[#1C1F26]"
        >
          {t('wd_bank_account_number_label')} <span className="text-[#C2321F]">*</span>
        </label>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            id="wd-account-number"
            type="text"
            inputMode="text"
            autoComplete="off"
            placeholder={t('wd_bank_account_number_placeholder')}
            disabled={props.isMutating}
            {...accountNumberField}
            onChange={(event) => {
              void accountNumberField.onChange(event);
              props.onClearBankLookup?.();
            }}
            className="h-11 min-w-0 flex-1 rounded-xl border border-[#C9C5BD] bg-white px-3.5 font-mono text-sm font-semibold tracking-wider text-[#1C1F26] placeholder-[#A9AEB8] outline-none focus:border-[#0E7C6B]"
          />
          {props.onLookupBankAccount && (
            <Button
              type="button"
              variant="secondary"
              size="md"
              disabled={!canLookup}
              isLoading={Boolean(props.isLookingUpBank)}
              loadingText={t('wd_bank_lookup_loading')}
              onClick={() => {
                void handleLookupAccountHolder();
              }}
            >
              {t('wd_bank_lookup_btn')}
            </Button>
          )}
        </div>
        {form.formState.errors.accountNumber?.message && (
          <p className="mt-1 text-xs font-semibold text-[#C2321F]" role="alert">
            {form.formState.errors.accountNumber.message}
          </p>
        )}
        <BankLookupFeedback
          bankLookupResult={props.bankLookupResult}
          bankLookupError={props.bankLookupError}
        />
      </div>

      <div>
        <label
          htmlFor="wd-account-holder"
          className="mb-1.5 block text-xs font-bold text-[#1C1F26]"
        >
          {t('wd_bank_account_holder_label')} <span className="text-[#C2321F]">*</span>
        </label>
        <input
          id="wd-account-holder"
          type="text"
          autoComplete="name"
          placeholder={t('wd_bank_account_holder_placeholder')}
          disabled={props.isMutating}
          {...accountNameField}
          onBlur={(event) => {
            void accountNameField.onBlur(event);
            const normalized = normalizeBankAccountHolderName(event.currentTarget.value);
            if (normalized.length > 0) {
              form.setValue('accountName', normalized, { shouldValidate: true });
            }
          }}
          className="h-11 w-full rounded-xl border border-[#C9C5BD] bg-white px-3.5 text-sm font-bold text-[#1C1F26] uppercase placeholder-[#A9AEB8] outline-none focus:border-[#0E7C6B]"
        />
        <p className="mt-1 text-xs font-medium text-[#5B6170]">{t('wd_bank_holder_hint')}</p>
        {form.formState.errors.accountName?.message && (
          <p className="mt-1 text-xs font-semibold text-[#C2321F]" role="alert">
            {form.formState.errors.accountName.message}
          </p>
        )}
      </div>

      <div className="flex items-center justify-end gap-2.5 border-t border-[#EFECE6] pt-3">
        <Button
          type="submit"
          variant="primary"
          size="md"
          isLoading={props.isMutating}
          loadingText={t('wd_bank_saving_loading')}
          leftIcon={<AppIcon name="check" size={16} />}
        >
          {t('wd_bank_save_btn')}
        </Button>
      </div>
    </form>
  );
};

/**
 * Renders the inline verification outcome banner (`VERIFIED` or `FAILED`) returned by
 * `POST /wallet/bank-accounts/:id/verify`.
 *
 * @param props - Verification response DTO and close callback.
 * @returns Success or error `InlineAlert` banner.
 */
const BankVerificationFeedbackAlert = (props: {
  result: VerifyBankAccountResponseDto;
  onDismiss: () => void;
}) => {
  const t = useTranslations('Wallet');

  if (props.result.verified) {
    return (
      <Toast
        isOpen
        variant="success"
        title={t('wd_bank_verify_success_title')}
        message={t('wd_bank_verify_success_desc', {
          account: props.result.maskedAccount,
        })}
        onClose={props.onDismiss}
      />
    );
  }

  let failedMessage = props.result.verificationMessage;
  if (props.result.verificationReasonCode === 'ACCOUNT_NAME_MISMATCH') {
    failedMessage = t('wd_bank_verify_mismatch_desc');
  } else if (props.result.verificationReasonCode === 'BANK_ACCOUNT_NOT_FOUND') {
    failedMessage = t('wd_bank_verify_not_found_desc');
  }

  return (
    <Toast
      isOpen
      variant="error"
      title={t('wd_bank_verify_failed_title')}
      message={failedMessage}
      onClose={props.onDismiss}
    />
  );
};

/**
 * Renders loading skeletons, empty state, or the beneficiary bank cards list without nested ternaries.
 *
 * @param props - Loading flag, bank items, quota state, verification/deletion state, and callbacks.
 * @returns Bank list body element.
 */
const BankAccountsListContent = (props: {
  isLoading: boolean;
  items: BankAccountItemDto[];
  quotaReached: boolean;
  confirmDeleteId: string | null;
  deletingBankAccountId: string | null;
  verifyingBankAccountId?: string | null;
  onOpenAddForm: () => void;
  onVerifyBank?: (id: string) => void;
  onRequestDelete: (id: string) => void;
  onCancelDelete: () => void;
  onConfirmDelete: (input: DeleteBankAccountInput) => void;
}) => {
  const t = useTranslations('Wallet');

  if (props.isLoading) {
    return (
      <div className="flex flex-col gap-3" aria-busy="true">
        {[1, 2].map((skeletonId) => (
          <div
            key={skeletonId}
            className="h-24 animate-pulse rounded-3xl border border-[#E2DED6] bg-[#EFECE6]"
          />
        ))}
      </div>
    );
  }

  if (props.items.length === 0) {
    return (
      <EmptyState
        mascotVariant="coin"
        mascotSize={84}
        title={t('wd_bank_empty_title')}
        description={t('wd_bank_empty_desc')}
        actionLabel={props.quotaReached ? undefined : t('wd_add_bank_btn')}
        onActionClick={props.quotaReached ? undefined : props.onOpenAddForm}
      />
    );
  }

  const isAnyVerifying =
    typeof props.verifyingBankAccountId === 'string' && props.verifyingBankAccountId.length > 0;

  return (
    <div className="flex flex-col gap-3">
      {props.items.map((item) => (
        <BankAccountListCard
          key={item.id}
          item={item}
          isConfirmingDelete={props.confirmDeleteId === item.id}
          isDeleting={props.deletingBankAccountId === item.id}
          isVerifying={props.verifyingBankAccountId === item.id}
          isAnyVerifying={isAnyVerifying}
          onVerifyBank={props.onVerifyBank}
          onRequestDelete={props.onRequestDelete}
          onCancelDelete={props.onCancelDelete}
          onConfirmDelete={props.onConfirmDelete}
        />
      ))}
    </div>
  );
};

/**
 * Renders either the Beneficiary Bank Accounts list (`mode="list"`) or Add Bank form (`mode="form"`).
 *
 * @param props - Display mode, bank account items, quota counters, loading/error states, and callbacks.
 * @returns Beneficiary bank management view inside `CoinWithdrawalModal`.
 */
export const WithdrawalBankAccountsStep = (props: {
  mode: 'list' | 'form';
  items: BankAccountItemDto[];
  supportedBanks?: readonly PopularVietnamBankOption[];
  activeCount: number;
  maxAllowed: number;
  includeDisabled: boolean;
  isLoading: boolean;
  isMutating: boolean;
  isLookingUpBank?: boolean;
  bankLookupResult?: LookupBankAccountResponseDto | null;
  bankLookupError?: string | null;
  deletingBankAccountId: string | null;
  verifyingBankAccountId?: string | null;
  verifyResult?: VerifyBankAccountResponseDto | null;
  listError: string | null;
  mutationError: string | null;
  mutationErrorCode: WithdrawalErrorCode | null;
  onToggleIncludeDisabled: (next: boolean) => void;
  onOpenAddForm: () => void;
  onSubmitAddBank: (input: CreateBankAccountInput) => void;
  onLookupBankAccount?: (
    input: LookupBankAccountInput,
  ) => Promise<LookupBankAccountResponseDto | null>;
  onClearBankLookup?: () => void;
  onVerifyBank?: (id: string) => void;
  onDeleteBank: (input: DeleteBankAccountInput) => void;
  onRetryList: () => void;
  onDismissError: () => void;
}) => {
  const t = useTranslations('Wallet');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const resolvedBanks =
    props.supportedBanks && props.supportedBanks.length > 0
      ? props.supportedBanks
      : POPULAR_VIETNAM_BANKS;

  if (props.mode === 'form') {
    return (
      <BankAccountCreateForm
        bankOptions={resolvedBanks}
        isMutating={props.isMutating}
        mutationError={props.mutationError}
        mutationErrorCode={props.mutationErrorCode}
        isLookingUpBank={props.isLookingUpBank}
        bankLookupResult={props.bankLookupResult}
        bankLookupError={props.bankLookupError}
        onLookupBankAccount={props.onLookupBankAccount}
        onClearBankLookup={props.onClearBankLookup}
        onDismissError={props.onDismissError}
        onSubmitAddBank={props.onSubmitAddBank}
      />
    );
  }

  const quotaReached = props.activeCount >= props.maxAllowed && props.maxAllowed > 0;

  const resolveListMutationErrorText = (): string | null => {
    if (!props.mutationError && !props.mutationErrorCode) {
      return null;
    }
    if (props.mutationErrorCode === 'BANK_VERIFICATION_PROVIDER_NOT_CONFIGURED') {
      return t('wd_err_bank_verify_not_configured');
    }
    if (props.mutationErrorCode === 'BANK_VERIFICATION_PROVIDER_UNAVAILABLE') {
      return t('wd_err_bank_verify_provider_unavailable');
    }
    if (props.mutationErrorCode === 'BANK_ACCOUNT_DISABLED') {
      return t('wd_err_bank_disabled');
    }
    if (props.mutationErrorCode === 'BANK_ACCOUNT_HAS_ACTIVE_WITHDRAWAL') {
      return t('wd_err_bank_has_active_withdrawal');
    }
    return props.mutationError ?? t('wd_err_bank_generic');
  };

  const listMutationErrorText = resolveListMutationErrorText();

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[#E2DED6] bg-[#FAF8F4] px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="primary">
            {t('wd_bank_quota_summary', {
              active: props.activeCount,
              max: props.maxAllowed,
            })}
          </Badge>

          <button
            type="button"
            onClick={() => {
              props.onToggleIncludeDisabled(!props.includeDisabled);
            }}
            className={`cursor-pointer rounded-full px-3 py-1 text-xs font-bold transition-colors ${
              props.includeDisabled
                ? 'bg-[#1C1F26] text-white'
                : 'border border-[#DAD6CE] bg-white text-[#5B6170] hover:bg-[#EFECE6]'
            }`}
          >
            {t('wd_bank_show_disabled')}
          </button>
        </div>

        <Button
          variant="primary"
          size="sm"
          disabled={quotaReached}
          leftIcon={<AppIcon name="plus" size={15} />}
          onClick={props.onOpenAddForm}
        >
          {t('wd_add_bank_btn')}
        </Button>
      </div>

      {quotaReached && (
        <p className="text-xs font-semibold text-[#7A5300]">
          {t('wd_bank_quota_reached_hint', { max: props.maxAllowed })}
        </p>
      )}

      <Toast
        isOpen={Boolean(props.listError)}
        variant="error"
        title={t('wd_bank_list_err_title')}
        message={props.listError ?? ''}
        actionLabel={t('ref_retry_action')}
        onActionClick={props.onRetryList}
        onClose={props.onDismissError}
      />

      {props.verifyResult && (
        <BankVerificationFeedbackAlert
          result={props.verifyResult}
          onDismiss={props.onDismissError}
        />
      )}

      <Toast
        isOpen={Boolean(listMutationErrorText)}
        variant="error"
        title={t('wd_bank_err_title')}
        message={listMutationErrorText ?? ''}
        onClose={props.onDismissError}
      />

      <BankAccountsListContent
        isLoading={props.isLoading}
        items={props.items}
        quotaReached={quotaReached}
        confirmDeleteId={confirmDeleteId}
        deletingBankAccountId={props.deletingBankAccountId}
        verifyingBankAccountId={props.verifyingBankAccountId}
        onOpenAddForm={props.onOpenAddForm}
        onVerifyBank={props.onVerifyBank}
        onRequestDelete={(targetId) => {
          setConfirmDeleteId(targetId);
        }}
        onCancelDelete={() => {
          setConfirmDeleteId(null);
        }}
        onConfirmDelete={(input) => {
          props.onDeleteBank(input);
          setConfirmDeleteId(null);
        }}
      />
    </div>
  );
};
