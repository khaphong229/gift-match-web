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
import { useEffect, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { AppIcon } from '@/components/icons';
import {
  Badge,
  Button,
  Card,
  Chip,
  EmptyState,
  InlineAlert,
  SearchInput,
  TextField,
  toast,
} from '@/components/ui';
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
      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-gm-tile border text-xs font-semibold ${
        props.isDisabled
          ? 'border-gm-outline bg-gm-surface-muted text-gm-ink-muted'
          : 'border-gm-outline bg-gm-primary-soft text-gm-primary-ink'
      }`}
    >
      {letters}
    </span>
  );
};

/**
 * Maps a bank verification status to its Vietnamese label.
 *
 * @param status - Bank verification status enum.
 * @returns Vietnamese status label.
 */
const resolveVerificationLabel = (status: BankVerificationStatus): string => {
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
  const isDisabled = props.item.status === 'DISABLED';
  const binText = resolveBankBinDisplay(props.item);
  const canVerify =
    !isDisabled && props.onVerifyBank !== undefined && props.item.verificationStatus !== 'VERIFIED';
  const isFailedVerification = props.item.verificationStatus === 'FAILED';

  return (
    <Card
      variant={isDisabled ? 'muted' : 'default'}
      padding="sm"
      radius="lg"
      className={isDisabled ? 'bg-gm-canvas opacity-75' : 'shadow-none'}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <BankMonogramBadge bankName={props.item.bankName} isDisabled={isDisabled} />

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <h4 className="text-sm font-semibold text-gm-ink sm:text-base">
                {props.item.bankName}
              </h4>
              <Badge variant={resolveBankVerificationBadgeVariant(props.item.verificationStatus)}>
                {resolveVerificationLabel(props.item.verificationStatus)}
              </Badge>
              {isDisabled && <Badge variant="neutral">Đã ngừng dùng</Badge>}
            </div>

            <p className="mt-1 font-mono text-sm font-semibold tracking-wider text-gm-ink">
              {props.item.maskedAccount}
            </p>
            <p className="mt-0.5 text-xs font-semibold text-gm-ink-muted">
              {props.item.accountName} · {`BIN ${binText}`}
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
                loadingText="Đang xác minh..."
                leftIcon={<AppIcon name={isFailedVerification ? 'refresh' : 'check'} size={15} />}
                onClick={() => {
                  props.onVerifyBank?.(props.item.id);
                }}
              >
                {isFailedVerification ? 'Xác minh lại' : 'Xác minh'}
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
              {isDisabled ? 'Xóa vĩnh viễn' : 'Gỡ'}
            </Button>
          </div>
        )}
      </div>

      {props.isConfirmingDelete && (
        <div className="mt-3.5 flex flex-wrap items-center justify-between gap-2.5 rounded-gm-tile border border-gm-error/25 bg-gm-error-soft px-3.5 py-2.5">
          <span className="text-xs font-semibold text-gm-error">
            {isDisabled
              ? 'Xác nhận xóa vĩnh viễn tài khoản ngân hàng này khỏi danh sách?'
              : 'Ngừng sử dụng tài khoản ngân hàng thụ hưởng này?'}
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={props.isDeleting}
              onClick={props.onCancelDelete}
            >
              Giữ lại
            </Button>
            {!isDisabled && (
              <Button
                variant="secondary"
                size="sm"
                isLoading={props.isDeleting}
                loadingText="Đang gỡ..."
                onClick={() => {
                  props.onConfirmDelete({ id: props.item.id });
                }}
              >
                Xác nhận gỡ
              </Button>
            )}
            <Button
              variant="danger"
              size="sm"
              isLoading={props.isDeleting}
              loadingText="Đang gỡ..."
              onClick={() => {
                props.onConfirmDelete({ id: props.item.id, permanent: true });
              }}
            >
              Xóa vĩnh viễn
            </Button>
          </div>
        </div>
      )}
    </Card>
  );
};

/**
 * Maps bank account creation error codes to localized feedback copy.
 *
 * @param options - Raw error message and structured error code.
 * @returns Localized error string, or `null` when no error is active.
 */
const resolveBankMutationErrorText = (options: {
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
    return 'Số lượng tài khoản ngân hàng đang hoạt động đã đạt mức tối đa.';
  }
  if (options.mutationErrorCode === 'DUPLICATE_BANK_ACCOUNT') {
    return 'Số tài khoản ngân hàng này đã tồn tại trong danh sách của bạn.';
  }
  if (options.mutationErrorCode === 'UNSUPPORTED_USER_BANK_BIN') {
    return 'Ngân hàng này hiện chưa được bật hỗ trợ rút tiền chi trả.';
  }
  if (options.mutationErrorCode === 'INVALID_BANK_BIN') {
    return 'Mã BIN ngân hàng không hợp lệ hoặc chưa được hỗ trợ.';
  }
  return options.mutationError ?? 'Không thể lưu tài khoản ngân hàng thụ hưởng.';
};

/**
 * Maps bank account list mutation error codes to localized feedback copy.
 *
 * @param options - Raw error message and structured error code.
 * @returns Localized error string, or `null` when no error is active.
 */
const resolveListMutationErrorText = (options: {
  mutationError: string | null;
  mutationErrorCode: WithdrawalErrorCode | null;
}): string | null => {
  if (!options.mutationError && !options.mutationErrorCode) {
    return null;
  }
  if (options.mutationErrorCode === 'BANK_VERIFICATION_PROVIDER_NOT_CONFIGURED') {
    return 'Cổng tra cứu tài khoản ngân hàng chưa được cấu hình trên hệ thống. Vui lòng liên hệ quản trị viên để kích hoạt.';
  }
  if (options.mutationErrorCode === 'BANK_VERIFICATION_PROVIDER_UNAVAILABLE') {
    return 'Cổng xác minh ngân hàng hiện tạm dừng hoặc không khả dụng. Vui lòng thử lại sau.';
  }
  if (options.mutationErrorCode === 'BANK_ACCOUNT_DISABLED') {
    return 'Tài khoản ngân hàng này đã ngừng sử dụng nên không thể xác minh.';
  }
  if (options.mutationErrorCode === 'BANK_ACCOUNT_HAS_ACTIVE_WITHDRAWAL') {
    return 'Không thể xóa tài khoản ngân hàng đang có lệnh rút tiền chờ xử lý.';
  }
  return options.mutationError ?? 'Không thể lưu tài khoản ngân hàng thụ hưởng.';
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
        <p className="text-xs font-semibold text-gm-ink">Chọn nhanh ngân hàng phổ biến</p>
        {props.bankOptions.length > 10 && (
          <SearchInput
            value={props.bankSearch}
            onChange={(event) => {
              props.onChangeSearch(event.target.value);
            }}
            placeholder="Tìm ngân hàng hoặc mã BIN..."
            className="h-9 w-56 border border-gm-outline bg-gm-surface"
            inputClassName="text-xs"
          />
        )}
      </div>
      <div className="flex max-h-36 flex-wrap gap-1.5 overflow-y-auto rounded-gm-tile border border-gm-outline bg-gm-canvas p-2.5">
        {filteredBankOptions.map((bank) => {
          const isSelected = !props.customBankMode && props.watchedBankBin === bank.bankBin;
          return (
            <Chip
              key={bank.bankBin}
              isSelected={isSelected}
              onClick={() => {
                if (!props.isMutating) {
                  props.onPickPresetBank(bank);
                }
              }}
              className={props.isMutating ? 'pointer-events-none opacity-60' : undefined}
            >
              {bank.shortName}
            </Chip>
          );
        })}

        <Chip
          isSelected={props.customBankMode}
          tone="muted"
          onClick={() => {
            if (!props.isMutating) {
              props.onEnableCustomBank();
            }
          }}
          className={props.isMutating ? 'pointer-events-none opacity-60' : undefined}
        >
          Ngân hàng khác
        </Chip>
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
}) => (
  <>
    {props.bankLookupResult?.found && props.bankLookupResult.accountName && (
      <p className="mt-1.5 text-xs font-semibold text-gm-success">
        {`Đã tìm thấy chủ tài khoản: ${props.bankLookupResult.accountName}`}
      </p>
    )}
    {props.bankLookupResult && !props.bankLookupResult.found && (
      <output className="mt-1.5 block text-xs font-semibold text-gm-coin-ink">
        {props.bankLookupResult.message ??
          'Không tra cứu được tên chủ tài khoản. Bạn có thể tự nhập thủ công.'}
      </output>
    )}
    {props.bankLookupError && (
      <p className="mt-1.5 text-xs font-semibold text-gm-error" role="alert">
        {props.bankLookupError}
      </p>
    )}
  </>
);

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
  const bankBinField = form.register('bankBin');
  const bankNameField = form.register('bankName');
  const accountNumberField = form.register('accountNumber');
  const accountNameField = form.register('accountName');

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
      {errorText && (
        <InlineAlert
          variant="error"
          title="Thông báo tài khoản ngân hàng"
          message={errorText}
          onClose={props.onDismissError}
        />
      )}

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
        <TextField
          id="wd-bank-bin"
          label="Mã BIN ngân hàng"
          required
          inputMode="numeric"
          placeholder="970436"
          disabled={props.isMutating}
          inputRef={bankBinField.ref}
          name={bankBinField.name}
          onBlur={(event) => {
            void bankBinField.onBlur(event);
          }}
          onChange={(event) => {
            void bankBinField.onChange(event);
            props.onClearBankLookup?.();
          }}
          error={form.formState.errors.bankBin?.message}
          inputClassName="font-mono text-sm font-semibold"
        />

        <div className="sm:col-span-2">
          <TextField
            id="wd-bank-name"
            label="Tên ngân hàng"
            required
            placeholder="Ví dụ: Ngân hàng TMCP Ngoại thương Việt Nam"
            disabled={props.isMutating}
            inputRef={bankNameField.ref}
            name={bankNameField.name}
            onBlur={(event) => {
              void bankNameField.onBlur(event);
            }}
            onChange={(event) => {
              void bankNameField.onChange(event);
            }}
            error={form.formState.errors.bankName?.message}
            inputClassName="text-sm font-medium"
          />
        </div>
      </div>

      <div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
          <div className="min-w-0 flex-1">
            <TextField
              id="wd-account-number"
              label="Số tài khoản nhận tiền"
              required
              inputMode="text"
              autoComplete="off"
              placeholder="Nhập chính xác số tài khoản (giữ nguyên số 0 đầu)"
              disabled={props.isMutating}
              inputRef={accountNumberField.ref}
              name={accountNumberField.name}
              onBlur={(event) => {
                void accountNumberField.onBlur(event);
              }}
              onChange={(event) => {
                void accountNumberField.onChange(event);
                props.onClearBankLookup?.();
              }}
              error={form.formState.errors.accountNumber?.message}
              inputClassName="font-mono text-sm font-semibold tracking-wider"
            />
          </div>
          {props.onLookupBankAccount && (
            <Button
              type="button"
              variant="secondary"
              size="md"
              disabled={!canLookup}
              isLoading={Boolean(props.isLookingUpBank)}
              loadingText="Đang tra cứu..."
              onClick={() => {
                void handleLookupAccountHolder();
              }}
              className="sm:mt-6.5"
            >
              Tra cứu
            </Button>
          )}
        </div>
        <BankLookupFeedback
          bankLookupResult={props.bankLookupResult}
          bankLookupError={props.bankLookupError}
        />
      </div>

      <TextField
        id="wd-account-holder"
        label="Tên chủ tài khoản (in hoa không dấu)"
        required
        autoComplete="name"
        placeholder="NGUYEN VAN A"
        disabled={props.isMutating}
        inputRef={accountNameField.ref}
        name={accountNameField.name}
        onChange={(event) => {
          void accountNameField.onChange(event);
        }}
        onBlur={(event) => {
          void accountNameField.onBlur(event);
          const normalized = normalizeBankAccountHolderName(event.currentTarget.value);
          if (normalized.length > 0) {
            form.setValue('accountName', normalized, { shouldValidate: true });
          }
        }}
        helperText="Hệ thống tự chuẩn hóa chữ in hoa không dấu khớp với tên đăng ký tại ngân hàng."
        error={form.formState.errors.accountName?.message}
        inputClassName="text-sm font-semibold uppercase"
      />

      <div className="flex items-center justify-end gap-2.5 border-t border-gm-outline pt-3">
        <Button
          type="submit"
          variant="primary"
          size="md"
          isLoading={props.isMutating}
          loadingText="Đang lưu..."
          leftIcon={<AppIcon name="check" size={16} />}
        >
          Lưu tài khoản ngân hàng
        </Button>
      </div>
    </form>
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
  if (props.isLoading) {
    return (
      <div className="flex flex-col gap-3" aria-busy="true">
        {[1, 2].map((skeletonId) => (
          <div
            key={skeletonId}
            className="h-24 animate-pulse rounded-gm-card-lg border border-gm-outline bg-gm-surface-muted"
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
        title="Chưa liên kết ngân hàng thụ hưởng"
        description="Lưu sẵn tài khoản ngân hàng để nhận tiền chi trả nhanh chóng khi rút xu."
        actionLabel={props.quotaReached ? undefined : 'Thêm ngân hàng'}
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
 * @returns Beneficiary bank management view inside `CoinWithdrawalModal` or `BankAccountsManagerModal`.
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
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const onDismissErrorRef = useRef(props.onDismissError);

  useEffect(() => {
    onDismissErrorRef.current = props.onDismissError;
  });

  const resolvedBanks =
    props.supportedBanks && props.supportedBanks.length > 0
      ? props.supportedBanks
      : POPULAR_VIETNAM_BANKS;

  const listMutationErrorText = resolveListMutationErrorText({
    mutationError: props.mutationError,
    mutationErrorCode: props.mutationErrorCode,
  });

  useEffect(() => {
    if (props.mode !== 'list' || !props.verifyResult) {
      return;
    }

    if (props.verifyResult.verified) {
      toast.success('Đã xác minh tài khoản ngân hàng', {
        message: `Tên chủ tài khoản ${props.verifyResult.maskedAccount} khớp với dữ liệu tra cứu từ ngân hàng.`,
      });
    } else {
      let failedMessage = props.verifyResult.verificationMessage;
      if (props.verifyResult.verificationReasonCode === 'ACCOUNT_NAME_MISMATCH') {
        failedMessage =
          'Tên chủ tài khoản không khớp với thông tin tại ngân hàng. Vui lòng kiểm tra lại số tài khoản và họ tên in hoa không dấu.';
      } else if (props.verifyResult.verificationReasonCode === 'BANK_ACCOUNT_NOT_FOUND') {
        failedMessage =
          'Không tìm thấy số tài khoản hợp lệ tại ngân hàng đã chọn. Vui lòng kiểm tra lại mã BIN và số tài khoản.';
      }
      toast.error('Xác minh tài khoản chưa khớp', {
        message: failedMessage,
      });
    }

    onDismissErrorRef.current();
  }, [props.mode, props.verifyResult]);

  useEffect(() => {
    if (props.mode !== 'list' || !listMutationErrorText) {
      return;
    }

    toast.error('Thông báo tài khoản ngân hàng', {
      message: listMutationErrorText,
    });
    onDismissErrorRef.current();
  }, [listMutationErrorText, props.mode]);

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

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-gm-tile border border-gm-outline bg-gm-canvas px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="primary">
            {`Đang hoạt động: ${props.activeCount}/${props.maxAllowed} tài khoản`}
          </Badge>

          <Chip
            isSelected={props.includeDisabled}
            onClick={() => {
              props.onToggleIncludeDisabled(!props.includeDisabled);
            }}
          >
            Hiện tài khoản đã gỡ
          </Chip>
        </div>

        <Button
          variant="primary"
          size="sm"
          disabled={quotaReached}
          leftIcon={<AppIcon name="plus" size={15} />}
          onClick={props.onOpenAddForm}
        >
          Thêm ngân hàng
        </Button>
      </div>

      {quotaReached && (
        <p className="text-xs font-semibold text-gm-coin-ink">
          {`Đã đạt giới hạn tối đa ${props.maxAllowed} tài khoản đang hoạt động. Gỡ bớt một tài khoản cũ nếu muốn thêm mới.`}
        </p>
      )}

      {props.listError && (
        <InlineAlert
          variant="error"
          title="Không thể tải danh sách ngân hàng"
          message={props.listError}
          actionLabel="Tải lại"
          onActionClick={props.onRetryList}
          onClose={props.onDismissError}
        />
      )}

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
