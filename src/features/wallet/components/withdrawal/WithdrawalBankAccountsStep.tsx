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
  BANK_ACCOUNT_NUMBER_MAX_LENGTH,
  BANK_ACCOUNT_NUMBER_MIN_LENGTH,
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
 * Renders a crisp bank logo image with graceful text fallback when missing or broken.
 *
 * @param props - Optional logo URL, bank display label, and layout size variant.
 * @returns Logo container element sized for either picker tiles or bank summary cards.
 */
const BankOptionLogo = (props: {
  logoUrl?: string | null;
  label: string;
  size?: 'tile' | 'md';
  decorative?: boolean;
}) => {
  const [brokenUrl, setBrokenUrl] = useState<string | null>(null);
  const trimmedUrl = props.logoUrl?.trim() ?? '';
  const showImage = trimmedUrl.length > 0 && brokenUrl !== trimmedUrl;
  const isTile = props.size === 'tile';
  const trimmedLabel = props.label.trim();
  const compactFallback = trimmedLabel.replaceAll(/\s+/gu, '').slice(0, 4).toUpperCase();
  let fallbackText = 'BANK';
  if (trimmedLabel.length > 0) {
    fallbackText = isTile ? trimmedLabel : compactFallback;
  }

  const containerClass = isTile
    ? 'flex h-full w-full items-center justify-center overflow-hidden'
    : 'relative inline-flex h-11 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-gm-outline/75 bg-white px-1.5 py-1';

  return (
    <span className={containerClass}>
      {showImage ? (
        // oxlint-disable-next-line nextjs/no-img-element
        <img
          src={trimmedUrl}
          alt={props.decorative ? '' : `Logo ${props.label}`}
          loading="lazy"
          decoding="async"
          className={
            isTile
              ? 'h-full w-full object-contain transition-transform duration-150 group-hover:scale-105'
              : 'h-full w-full object-contain'
          }
          onError={() => {
            setBrokenUrl(trimmedUrl);
          }}
        />
      ) : (
        <span
          aria-hidden={props.decorative ? 'true' : undefined}
          className={
            isTile
              ? 'max-w-full truncate px-1 text-xs font-bold tracking-tight text-gm-ink'
              : 'max-w-full truncate text-[11px] font-bold tracking-tight text-gm-ink-muted'
          }
        >
          {fallbackText}
        </span>
      )}
    </span>
  );
};

const pickNonEmptyText = (value: string | null | undefined): string | null => {
  const trimmed = value?.trim() ?? '';
  return trimmed.length > 0 ? trimmed : null;
};

const resolveBankAccountCardDisplay = (options: {
  item: BankAccountItemDto;
  supportedBanks: readonly PopularVietnamBankOption[];
}) => {
  const itemBin = pickNonEmptyText(options.item.bankBin) ?? pickNonEmptyText(options.item.bankBIN);
  const matchedBank =
    itemBin === null
      ? null
      : (options.supportedBanks.find((bank) => bank.bankBin === itemBin) ?? null);

  return {
    shortName: pickNonEmptyText(options.item.shortName) ?? pickNonEmptyText(matchedBank?.shortName),
    logoUrl: pickNonEmptyText(options.item.logoUrl) ?? pickNonEmptyText(matchedBank?.logoUrl),
    accountNumber: pickNonEmptyText(options.item.accountNumber) ?? options.item.maskedAccount,
  };
};

/**
 * Renders a single beneficiary bank account card with bank logo, full & short bank names,
 * unmasked account number, verification status, provider verify action, and 2-step delete confirmation.
 *
 * @param props - Bank account DTO, supported bank catalog, verification/deletion state, and action callbacks.
 * @returns Bank account list item card.
 */
const BankAccountListCard = (props: {
  item: BankAccountItemDto;
  supportedBanks: readonly PopularVietnamBankOption[];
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
  const display = resolveBankAccountCardDisplay({
    item: props.item,
    supportedBanks: props.supportedBanks,
  });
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
          <BankOptionLogo
            logoUrl={display.logoUrl}
            label={display.shortName ?? props.item.bankName}
            size="md"
          />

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

            {display.shortName && (
              <p className="mt-0.5 text-xs font-semibold text-gm-ink-muted">{display.shortName}</p>
            )}

            <p className="mt-1 font-mono text-sm font-semibold tracking-wider text-gm-ink">
              {display.accountNumber}
            </p>
            <p className="mt-0.5 text-xs font-semibold text-gm-ink-muted">
              {props.item.accountName}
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
  if (options.mutationErrorCode === 'INVALID_BANK_ACCOUNT_NAME') {
    return 'Tên chủ tài khoản không hợp lệ. Vui lòng nhập đầy đủ họ tên in hoa không dấu.';
  }
  if (options.mutationErrorCode === 'BANK_ACCOUNT_NOT_FOUND') {
    return 'Không tìm thấy số tài khoản hợp lệ tại ngân hàng đã chọn. Vui lòng kiểm tra lại.';
  }
  if (options.mutationErrorCode === 'ACCOUNT_NAME_MISMATCH') {
    return 'Tên chủ tài khoản không khớp với số tài khoản tại ngân hàng đã chọn. Vui lòng kiểm tra lại.';
  }
  if (options.mutationErrorCode === 'BANK_VERIFICATION_PROVIDER_NOT_CONFIGURED') {
    return 'Cổng tra cứu tài khoản ngân hàng chưa được cấu hình trên hệ thống. Vui lòng liên hệ quản trị viên.';
  }
  if (options.mutationErrorCode === 'BANK_VERIFICATION_PROVIDER_UNAVAILABLE') {
    return 'Cổng tra cứu tài khoản ngân hàng hiện tạm dừng hoặc không khả dụng. Vui lòng thử lại sau.';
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
 * Normalizes Vietnamese text into lowercase ASCII for accent-insensitive bank name searching.
 *
 * @param raw - Raw bank name or search query.
 * @returns Lowercase diacritic-free string.
 */
const normalizeBankSearchText = (raw: string): string =>
  raw
    .normalize('NFD')
    .replaceAll(/[\u0300-\u036F]/gu, '')
    .replaceAll('đ', 'd')
    .replaceAll('Đ', 'd')
    .trim()
    .toLowerCase();

/**
 * Filters supported banks by search query (by short name, full bank name, or bank code),
 * returning all supported banks when the search box is empty.
 *
 * @param options - Full bank list and search text.
 * @returns Filtered bank list and whether search is active.
 */
const resolveVisibleBankOptions = (options: {
  bankOptions: readonly PopularVietnamBankOption[];
  bankSearch: string;
}): { items: readonly PopularVietnamBankOption[]; isSearching: boolean } => {
  const normalizedQuery = normalizeBankSearchText(options.bankSearch);
  if (normalizedQuery.length === 0) {
    return { items: options.bankOptions, isSearching: false };
  }

  const matched = options.bankOptions.filter(
    (bank) =>
      normalizeBankSearchText(bank.shortName).includes(normalizedQuery) ||
      normalizeBankSearchText(bank.bankName).includes(normalizedQuery) ||
      (bank.bankCode ? normalizeBankSearchText(bank.bankCode).includes(normalizedQuery) : false),
  );
  return { items: matched, isSearching: true };
};

/**
 * Renders the searchable supported-bank picker displaying all supported banks with admin-configured logos.
 * Does not allow free-form custom bank entry.
 *
 * @param props - Bank options, search query, active selection, and selection callback.
 * @returns Preset bank selection panel with bank logos.
 */
const BankPresetPickerSection = (props: {
  bankOptions: readonly PopularVietnamBankOption[];
  bankSearch: string;
  watchedBankBin: string;
  isMutating: boolean;
  onChangeSearch: (value: string) => void;
  onPickPresetBank: (bank: PopularVietnamBankOption) => void;
}) => {
  const { items: visibleBankOptions, isSearching } = resolveVisibleBankOptions({
    bankOptions: props.bankOptions,
    bankSearch: props.bankSearch,
  });

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold text-gm-ink">
          Chọn ngân hàng
          <span className="ml-0.5 text-gm-error">*</span>
        </p>
        <SearchInput
          value={props.bankSearch}
          onChange={(event) => {
            props.onChangeSearch(event.target.value);
          }}
          placeholder="Tìm theo tên ngân hàng..."
          className="h-9 w-56 border border-gm-outline bg-gm-surface"
          inputClassName="text-xs"
        />
      </div>

      <div className="max-h-56 overflow-y-auto rounded-gm-tile border border-gm-outline bg-gm-canvas p-2.5">
        {visibleBankOptions.length === 0 ? (
          <p className="py-4 text-center text-xs font-medium text-gm-ink-muted">
            {isSearching
              ? `Không tìm thấy ngân hàng phù hợp với "${props.bankSearch.trim()}".`
              : 'Chưa có ngân hàng nào được bật hỗ trợ rút tiền.'}
          </p>
        ) : (
          <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
            {visibleBankOptions.map((bank) => {
              const isSelected = props.watchedBankBin === bank.bankBin;
              return (
                <button
                  key={bank.bankBin}
                  type="button"
                  disabled={props.isMutating}
                  aria-pressed={isSelected}
                  aria-label={bank.shortName}
                  title={`${bank.bankName} (${bank.shortName})`}
                  onClick={() => {
                    if (!props.isMutating) {
                      props.onPickPresetBank(bank);
                    }
                  }}
                  className={`group relative flex h-14 w-full cursor-pointer items-center justify-center overflow-hidden rounded-xl border bg-white px-2.5 py-1.5 transition-all disabled:pointer-events-none disabled:opacity-60 ${
                    isSelected
                      ? 'border-gm-primary shadow-xs ring-2 ring-gm-primary/25'
                      : 'border-gm-outline hover:border-gm-ink/35 hover:shadow-xs'
                  }`}
                >
                  <BankOptionLogo
                    logoUrl={bank.logoUrl}
                    label={bank.shortName}
                    size="tile"
                    decorative
                  />
                  {isSelected && (
                    <span
                      aria-hidden="true"
                      className="absolute top-1 right-1 flex h-4 w-4 items-center justify-center rounded-full bg-gm-primary text-white shadow-xs"
                    >
                      <AppIcon name="check" size={10} />
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

type VerifiedBankLookupSnapshot = {
  bankBin: string;
  accountNumber: string;
  accountName: string;
};

type BankLookupFeedbackBanner = {
  tone: 'success' | 'error' | 'muted';
  text: string;
  isAlert: boolean;
};

const resolveBankLookupFeedbackBanner = (options: {
  bankLookupResult?: LookupBankAccountResponseDto | null;
  bankLookupError?: string | null;
  isLookupRequired?: boolean;
  canLookup?: boolean;
  isCurrentInputVerified?: boolean;
}): BankLookupFeedbackBanner | null => {
  if (options.bankLookupError) {
    return { tone: 'error', text: options.bankLookupError, isAlert: true };
  }

  const result = options.bankLookupResult;
  if (result) {
    const isMatched =
      result.found &&
      result.matched !== false &&
      Boolean(result.accountName) &&
      options.isCurrentInputVerified !== false;
    if (isMatched && result.accountName) {
      return {
        tone: 'success',
        text: `Đã xác thực tài khoản khớp chủ tài khoản: ${result.accountName}`,
        isAlert: false,
      };
    }

    const fallbackText =
      result.reasonCode === 'ACCOUNT_NAME_MISMATCH'
        ? 'Tên chủ tài khoản không khớp với số tài khoản tại ngân hàng đã chọn. Vui lòng kiểm tra lại.'
        : 'Không tìm thấy số tài khoản hợp lệ tại ngân hàng đã chọn. Vui lòng kiểm tra lại.';
    return {
      tone: 'error',
      text: result.message ?? fallbackText,
      isAlert: true,
    };
  }

  if (!options.isLookupRequired) {
    return null;
  }

  return {
    tone: 'muted',
    text: options.canLookup
      ? 'Bấm "Tra cứu" để kiểm tra số tài khoản và đối chiếu tên chủ tài khoản trước khi lưu.'
      : 'Nhập đầy đủ số tài khoản (6–20 chữ số) và tên chủ tài khoản để tra cứu xác thực.',
    isAlert: false,
  };
};

/**
 * Renders VietQR account lookup & holder-name matching status feedback beneath the form fields.
 *
 * @param props - Lookup result DTO, error string, and helper state.
 * @returns Lookup status message or helper hint.
 */
const BankLookupFeedback = (props: {
  bankLookupResult?: LookupBankAccountResponseDto | null;
  bankLookupError?: string | null;
  isLookupRequired?: boolean;
  canLookup?: boolean;
  isCurrentInputVerified?: boolean;
}) => {
  const banner = resolveBankLookupFeedbackBanner(props);
  if (!banner) {
    return null;
  }

  let toneClass = 'font-medium text-gm-ink-muted';
  if (banner.tone === 'success') {
    toneClass = 'font-semibold text-gm-success';
  } else if (banner.tone === 'error') {
    toneClass = 'font-semibold text-gm-error';
  }

  return (
    <p className={`mt-1.5 text-xs ${toneClass}`} role={banner.isAlert ? 'alert' : undefined}>
      {banner.text}
    </p>
  );
};

const isValidBankHolderName = (raw: string | undefined): boolean => {
  const normalized = normalizeBankAccountHolderName(raw ?? '');
  return normalized.length >= 2 && normalized.length <= 120 && /^[A-Z0-9 .'-]+$/u.test(normalized);
};

const canLookupBankAccount = (options: {
  hasLookupHandler: boolean;
  bankBin: string | undefined;
  accountNumber: string | undefined;
  accountName: string | undefined;
  isMutating: boolean;
  isLookingUpBank: boolean | undefined;
}): boolean => {
  const normalizedAccount = (options.accountNumber ?? '').trim();
  return (
    options.hasLookupHandler &&
    /^\d{6,12}$/u.test((options.bankBin ?? '').trim()) &&
    /^\d+$/u.test(normalizedAccount) &&
    normalizedAccount.length >= BANK_ACCOUNT_NUMBER_MIN_LENGTH &&
    normalizedAccount.length <= BANK_ACCOUNT_NUMBER_MAX_LENGTH &&
    isValidBankHolderName(options.accountName) &&
    !options.isMutating &&
    !options.isLookingUpBank
  );
};

const isVerifiedBankInput = (options: {
  verifiedSnapshot: VerifiedBankLookupSnapshot | null;
  bankLookupResult?: LookupBankAccountResponseDto | null;
  bankLookupError?: string | null;
  bankBin: string;
  accountNumber: string;
  accountName: string;
}): boolean => {
  if (
    !options.verifiedSnapshot ||
    options.bankLookupError ||
    options.bankLookupResult?.found !== true ||
    options.bankLookupResult.matched === false
  ) {
    return false;
  }

  return (
    options.verifiedSnapshot.bankBin === options.bankBin.trim() &&
    options.verifiedSnapshot.accountNumber === options.accountNumber.trim() &&
    options.verifiedSnapshot.accountName === normalizeBankAccountHolderName(options.accountName)
  );
};

const extractMatchedHolderName = (
  result: LookupBankAccountResponseDto | null,
  expectedNormalizedName: string,
): string | null => {
  if (result?.found !== true || result.matched === false || !result.accountName) {
    return null;
  }
  const normalizedMatchedName = normalizeBankAccountHolderName(result.accountName);
  return normalizedMatchedName === expectedNormalizedName ? normalizedMatchedName : null;
};

const canSubmitBankAccount = (options: {
  selectedBank: PopularVietnamBankOption | null;
  isMutating: boolean;
  isLookingUpBank: boolean | undefined;
  isLookupRequired: boolean;
  isCurrentInputVerified: boolean;
}): boolean =>
  Boolean(options.selectedBank) &&
  !options.isMutating &&
  !options.isLookingUpBank &&
  (!options.isLookupRequired || options.isCurrentInputVerified);

const SelectedBankSummaryCard = (props: { bank: PopularVietnamBankOption | null }) => {
  if (!props.bank) {
    return null;
  }
  return (
    <section
      aria-label="Ngân hàng đã chọn"
      className="flex items-center gap-3 rounded-gm-tile border border-gm-outline bg-gm-canvas px-3.5 py-2.5"
    >
      <BankOptionLogo logoUrl={props.bank.logoUrl} label={props.bank.shortName} size="md" />
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-gm-ink">{props.bank.bankName}</p>
        <p className="truncate text-xs font-medium text-gm-ink-muted">{props.bank.shortName}</p>
      </div>
    </section>
  );
};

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
  const [bankSearch, setBankSearch] = useState('');
  const [verifiedSnapshot, setVerifiedSnapshot] = useState<VerifiedBankLookupSnapshot | null>(null);

  const form = useForm<AddBankAccountFormValues>({
    resolver: zodResolver(AddBankAccountValidation),
    mode: 'onBlur',
    reValidateMode: 'onChange',
    defaultValues: {
      bankBin: props.bankOptions[0]?.bankBin ?? '',
      bankName: props.bankOptions[0]?.bankName ?? '',
      accountNumber: '',
      accountName: '',
    },
  });

  const watchedBankBin = form.watch('bankBin');
  const watchedAccountNumber = form.watch('accountNumber');
  const watchedAccountName = form.watch('accountName');
  const accountNumberLength = watchedAccountNumber.length;
  const accountNumberField = form.register('accountNumber');
  const accountNameField = form.register('accountName');

  useEffect(() => {
    const targetBank =
      props.bankOptions.find((bank) => bank.bankBin === watchedBankBin) ?? props.bankOptions[0];
    if (!targetBank) {
      return;
    }
    if (form.getValues('bankBin') !== targetBank.bankBin) {
      form.setValue('bankBin', targetBank.bankBin, { shouldValidate: false });
    }
    if (form.getValues('bankName') !== targetBank.bankName) {
      form.setValue('bankName', targetBank.bankName, { shouldValidate: false });
    }
  }, [form, props.bankOptions, watchedBankBin]);

  const selectedBank =
    props.bankOptions.find((bank) => bank.bankBin === watchedBankBin) ??
    props.bankOptions[0] ??
    null;

  const isLookupRequired = props.onLookupBankAccount !== undefined;

  const canLookup = canLookupBankAccount({
    hasLookupHandler: isLookupRequired,
    bankBin: watchedBankBin,
    accountNumber: watchedAccountNumber,
    accountName: watchedAccountName,
    isMutating: props.isMutating,
    isLookingUpBank: props.isLookingUpBank,
  });

  const isCurrentInputVerified = isVerifiedBankInput({
    verifiedSnapshot,
    bankLookupResult: props.bankLookupResult,
    bankLookupError: props.bankLookupError,
    bankBin: watchedBankBin,
    accountNumber: watchedAccountNumber,
    accountName: watchedAccountName,
  });

  const canSubmitBank = canSubmitBankAccount({
    selectedBank,
    isMutating: props.isMutating,
    isLookingUpBank: props.isLookingUpBank,
    isLookupRequired,
    isCurrentInputVerified,
  });

  const resetLookupVerification = () => {
    setVerifiedSnapshot(null);
    props.onClearBankLookup?.();
  };

  const handlePickPresetBank = (bank: PopularVietnamBankOption) => {
    form.setValue('bankBin', bank.bankBin, { shouldValidate: true });
    form.setValue('bankName', bank.bankName, { shouldValidate: true });
    resetLookupVerification();
  };

  const handleLookupAccountHolder = async () => {
    if (!props.onLookupBankAccount || !canLookup) {
      return;
    }
    const cleanBin = watchedBankBin.trim();
    const cleanAccountNumber = watchedAccountNumber.trim();
    const normalizedInputName = normalizeBankAccountHolderName(watchedAccountName);
    if (watchedAccountName !== normalizedInputName) {
      form.setValue('accountName', normalizedInputName, { shouldValidate: true });
    }

    setVerifiedSnapshot(null);
    const result = await props.onLookupBankAccount({
      bankBin: cleanBin,
      accountNumber: cleanAccountNumber,
      accountName: normalizedInputName,
    });

    const matchedName = extractMatchedHolderName(result, normalizedInputName);
    if (matchedName) {
      form.setValue('accountName', matchedName, { shouldValidate: true });
      setVerifiedSnapshot({
        bankBin: cleanBin,
        accountNumber: cleanAccountNumber,
        accountName: matchedName,
      });
    }
  };

  const errorText = resolveBankMutationErrorText({
    mutationError: props.mutationError,
    mutationErrorCode: props.mutationErrorCode,
  });

  const handleValidSubmit = (values: AddBankAccountFormValues) => {
    if (!selectedBank || (isLookupRequired && !isCurrentInputVerified)) {
      return;
    }
    props.onSubmitAddBank({
      bankBin: selectedBank.bankBin,
      bankName: selectedBank.bankName,
      accountName: values.accountName,
      accountNumber: values.accountNumber,
    });
  };

  const bankSelectionError =
    form.formState.errors.bankBin?.message ?? form.formState.errors.bankName?.message;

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
        watchedBankBin={watchedBankBin}
        isMutating={props.isMutating}
        onChangeSearch={setBankSearch}
        onPickPresetBank={handlePickPresetBank}
      />

      <SelectedBankSummaryCard bank={selectedBank} />

      {bankSelectionError && (
        <p className="text-xs font-semibold text-gm-error" role="alert">
          {bankSelectionError}
        </p>
      )}

      <TextField
        id="wd-account-number"
        label="Số tài khoản nhận tiền"
        required
        inputMode="numeric"
        maxLength={BANK_ACCOUNT_NUMBER_MAX_LENGTH}
        autoComplete="off"
        placeholder="Vui lòng nhập chính xác số tài khoản"
        rightSlot={
          <span
            className={`text-xs font-medium tabular-nums ${
              accountNumberLength >= BANK_ACCOUNT_NUMBER_MAX_LENGTH
                ? 'text-gm-primary-ink'
                : 'text-gm-ink-muted'
            }`}
          >
            {`${accountNumberLength}/${BANK_ACCOUNT_NUMBER_MAX_LENGTH}`}
          </span>
        }
        disabled={props.isMutating}
        inputRef={accountNumberField.ref}
        name={accountNumberField.name}
        onBlur={(event) => {
          void accountNumberField.onBlur(event);
        }}
        onChange={(event) => {
          const digitsOnly = event.target.value
            .replaceAll(/\D+/gu, '')
            .slice(0, BANK_ACCOUNT_NUMBER_MAX_LENGTH);
          if (event.target.value !== digitsOnly) {
            event.target.value = digitsOnly;
          }
          void accountNumberField.onChange(event);
          resetLookupVerification();
        }}
        error={form.formState.errors.accountNumber?.message}
        inputClassName="font-mono text-sm font-semibold tracking-wider"
      />

      <div>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start">
          <div className="min-w-0 flex-1">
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
                resetLookupVerification();
              }}
              onBlur={(event) => {
                void accountNameField.onBlur(event);
                const normalized = normalizeBankAccountHolderName(event.currentTarget.value);
                if (normalized.length > 0 && normalized !== event.currentTarget.value) {
                  form.setValue('accountName', normalized, { shouldValidate: true });
                }
              }}
              error={form.formState.errors.accountName?.message}
              inputClassName="text-sm font-semibold uppercase"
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
          isLookupRequired={isLookupRequired}
          canLookup={canLookup}
          isCurrentInputVerified={isCurrentInputVerified}
        />
      </div>

      <div className="flex items-center justify-end gap-2.5 border-t border-gm-outline pt-3">
        <Button
          type="submit"
          variant="primary"
          size="md"
          disabled={!canSubmitBank}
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
  supportedBanks: readonly PopularVietnamBankOption[];
  maxAllowed: number;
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
    const emptyDescription =
      props.maxAllowed > 0
        ? `Liên kết tối đa ${props.maxAllowed} tài khoản ngân hàng chính chủ để nhận tiền chi trả nhanh chóng khi rút xu.`
        : 'Lưu sẵn tài khoản ngân hàng chính chủ để nhận tiền chi trả nhanh chóng khi rút xu.';

    return (
      <EmptyState
        mascotVariant="coin"
        mascotSize={84}
        title="Chưa liên kết ngân hàng thụ hưởng"
        description={emptyDescription}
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
          supportedBanks={props.supportedBanks}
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
      const accountLabel =
        pickNonEmptyText(props.verifyResult.accountNumber) ?? props.verifyResult.maskedAccount;
      toast.success('Đã xác minh tài khoản ngân hàng', {
        message: `Tên chủ tài khoản ${accountLabel} khớp với dữ liệu tra cứu từ ngân hàng.`,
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
  const showQuotaHeader = props.isLoading || props.items.length > 0;

  return (
    <div className="flex flex-col gap-4">
      {showQuotaHeader && (
        <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-gm-tile border border-gm-outline bg-gm-canvas px-4 py-3">
          <Badge variant="success">
            {`Đang hoạt động: ${props.activeCount}/${props.maxAllowed} tài khoản`}
          </Badge>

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
      )}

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
        supportedBanks={resolvedBanks}
        maxAllowed={props.maxAllowed}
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
