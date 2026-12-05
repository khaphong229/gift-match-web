'use client';

/**
 * Hộp thoại Chuyển tiền thủ công (VietQR) cho Admin thuộc Mục 8 (`/admin/withdrawals`):
 * - Gọi `GET /admin/withdrawals/:id/manual-transfer-info` để lấy tài khoản ngân hàng thụ hưởng
 *   đã giải mã và sinh ảnh mã VietQR theo đúng số tiền thực nhận (`netVnd`).
 * - Bắt buộc Admin tải lên hình ảnh bill đã chuyển khoản (`JPG`/`PNG`/`WebP`, `<= 10 MB`)
 *   mới mở khóa nút xác nhận đã thanh toán (`POST /admin/withdrawals/:id/manual-transfer/confirm`).
 * - Ảnh bill chỉ lưu trữ và hiển thị nội bộ ở Admin, không gửi cho người dùng cuối.
 */

import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { useState } from 'react';
import { AppIcon } from '@/components/icons';
import { Badge, Button, CoinBadge, Modal, Toast } from '@/components/ui';
import type {
  AdminConfirmManualTransferInput,
  AdminManualTransferInfoDto,
  AdminWithdrawalItemDto,
} from '@/features/admin-billing/types/adminWithdrawalWalletReferral.types';
import { trimToUndefined } from '@/features/admin-billing/utils/adminFormParsers';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';
import { formatAdminUserLabel } from './shared/AdminTableLayout';

const ALLOWED_BILL_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_BILL_SIZE_BYTES = 10 * 1024 * 1024;

/**
 * Renders the VietQR image and decrypted beneficiary transfer info card inside `AdminManualTransferModal`.
 *
 * @param props - Loaded manual transfer VietQR DTO, copied field indicator, and clipboard handler.
 * @returns Two-column VietQR & bank transfer instruction card.
 */
const ManualTransferVietQrPanel = (props: {
  info: AdminManualTransferInfoDto;
  copiedField: 'account' | 'content' | null;
  onCopy: (field: 'account' | 'content', value: string) => void;
}) => {
  const t = useTranslations('AdminBilling');

  return (
    <div className="grid grid-cols-1 gap-4 rounded-2xl border border-[#C7E4DD] bg-[#F4FAF8]/70 p-4 md:grid-cols-[220px_minmax(0,1fr)]">
      <div className="flex flex-col items-center justify-center rounded-2xl border border-[#DCE8E4] bg-white p-3">
        <Image
          src={props.info.vietQrImageUrl}
          alt={t('wd_manual_qr_alt')}
          width={208}
          height={208}
          unoptimized
          className="h-52 w-52 rounded-xl object-contain"
        />
        <div className="mt-2 flex flex-wrap items-center justify-center gap-1.5">
          <span className="text-[11px] font-semibold text-[#5B6170]">
            {t('wd_payout_method_label')}:
          </span>
          <Badge variant="primary">
            {props.info.payoutMethodLabel || t('wd_payout_method_manual')}
          </Badge>
        </div>
      </div>

      <div className="flex min-w-0 flex-col justify-between gap-3">
        <div className="grid grid-cols-2 gap-2.5 rounded-xl border border-[#DCE8E4] bg-white p-3">
          <div>
            <p className="text-[11px] font-semibold text-[#5B6170]">{t('wd_col_coins')}</p>
            <div className="mt-1">
              <CoinBadge amount={props.info.coinAmount} size="sm" />
            </div>
          </div>
          <div>
            <p className="text-[11px] font-semibold text-[#5B6170]">{t('conv_sim_net')}</p>
            <p className="mt-1 text-base font-black text-[#0E7C6B]">
              {formatCurrencyVnd(props.info.netVnd)}
            </p>
          </div>
        </div>

        <div className="space-y-2 rounded-xl border border-[#DCE8E4] bg-white p-3">
          <div className="flex items-start justify-between gap-2">
            <span className="font-semibold text-[#5B6170]">{t('wd_col_beneficiary')}</span>
            <span className="text-right font-bold text-[#1C1F26]">
              {props.info.bankName} (BIN: {props.info.bankBIN})
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-[#EEEAE2] pt-2">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-[#5B6170]">
                {t('wd_manual_account_number_label')}
              </p>
              <p className="font-mono text-sm font-black text-[#1C1F26]">
                {props.info.accountNumber}
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              leftIcon={
                <AppIcon name={props.copiedField === 'account' ? 'check' : 'copy'} size={13} />
              }
              onClick={() => {
                props.onCopy('account', props.info.accountNumber);
              }}
            >
              {props.copiedField === 'account'
                ? t('wd_manual_copied_btn')
                : t('wd_manual_copy_btn')}
            </Button>
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-[#EEEAE2] pt-2">
            <span className="font-semibold text-[#5B6170]">
              {t('wd_manual_account_name_label')}
            </span>
            <span className="text-right font-extrabold text-[#1C1F26]">
              {props.info.accountName}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-[#EEEAE2] pt-2">
            <div className="min-w-0">
              <p className="text-[11px] font-semibold text-[#5B6170]">
                {t('wd_manual_transfer_content_label')}
              </p>
              <p className="truncate font-mono text-xs font-bold text-[#1C1F26]">
                {props.info.transferContent}
              </p>
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              leftIcon={
                <AppIcon name={props.copiedField === 'content' ? 'check' : 'copy'} size={13} />
              }
              onClick={() => {
                props.onCopy('content', props.info.transferContent);
              }}
            >
              {props.copiedField === 'content'
                ? t('wd_manual_copied_btn')
                : t('wd_manual_copy_btn')}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
};

/**
 * Renders the mandatory bill/receipt image upload section inside `AdminManualTransferModal`.
 *
 * @param props - Reset key for clearing the file input, selected bill file & data-URL preview, and handlers.
 * @returns Mandatory bill upload box with preview.
 */
const ManualTransferBillUploadBox = (props: {
  inputResetKey: number;
  billFile: File | null;
  billPreviewUrl: string | null;
  onFileChange: (event: React.ChangeEvent<HTMLInputElement>) => void;
  onClearFile: () => void;
}) => {
  const t = useTranslations('AdminBilling');

  return (
    <div className="rounded-2xl border border-[#DAD6CE] bg-[#FAF8F4]/70 p-4">
      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
        <label htmlFor="wd-manual-bill-input" className="text-xs font-extrabold text-[#1C1F26]">
          {t('wd_manual_bill_upload_label')} *
        </label>
        {props.billFile && (
          <button
            type="button"
            onClick={props.onClearFile}
            className="cursor-pointer text-[11px] font-bold text-[#0E7C6B] underline-offset-2 hover:underline"
          >
            {t('wd_manual_bill_clear_btn')}
          </button>
        )}
      </div>
      <p className="mb-3 text-[11px] text-[#5B6170]">{t('wd_manual_bill_upload_hint')}</p>

      <input
        key={props.inputResetKey}
        id="wd-manual-bill-input"
        type="file"
        accept="image/jpeg,image/png,image/webp"
        onChange={props.onFileChange}
        className="block w-full cursor-pointer rounded-xl border border-dashed border-[#0E7C6B]/45 bg-white px-3 py-2.5 text-xs font-semibold text-[#1C1F26] file:mr-3 file:cursor-pointer file:rounded-full file:border-0 file:bg-[#E2F1EE] file:px-3 file:py-1 file:text-xs file:font-bold file:text-[#0E7C6B] hover:border-[#0E7C6B]"
      />

      {props.billPreviewUrl && props.billFile && (
        <div className="mt-3 flex flex-col items-start gap-2 rounded-xl border border-[#DCE8E4] bg-white p-3">
          <div className="flex w-full items-center justify-between gap-2 text-[11px] font-semibold text-[#4E5563]">
            <span className="truncate">{props.billFile.name}</span>
            <span className="shrink-0">
              {Math.max(1, Math.round(props.billFile.size / 1024))} KB
            </span>
          </div>
          <Image
            src={props.billPreviewUrl}
            alt={t('wd_manual_bill_upload_label')}
            width={360}
            height={240}
            unoptimized
            className="max-h-60 w-auto rounded-lg border border-[#E2DED6] object-contain"
          />
        </div>
      )}
    </div>
  );
};

/**
 * Renders the Admin Manual Bank Transfer modal with VietQR code and mandatory transfer bill upload.
 *
 * @param props - Target withdrawal order, loaded manual transfer VietQR info, loading/submit states, and callbacks.
 * @returns Manual transfer modal or `null` when no order is selected.
 */
export const AdminManualTransferModal = (props: {
  order: AdminWithdrawalItemDto | null;
  manualInfo: AdminManualTransferInfoDto | null;
  isLoadingInfo: boolean;
  infoError: string | null;
  isSubmitting: boolean;
  submitError: string | null;
  onClose: () => void;
  onRetryLoadInfo: (withdrawalId: string) => void;
  onDismissError?: () => void;
  onConfirmManualTransfer: (input: AdminConfirmManualTransferInput) => void;
}) => {
  const t = useTranslations('AdminBilling');

  const [inputResetKey, setInputResetKey] = useState(0);
  const [billFile, setBillFile] = useState<File | null>(null);
  const [billPreviewUrl, setBillPreviewUrl] = useState<string | null>(null);
  const [bankTransferReference, setBankTransferReference] = useState('');
  const [note, setNote] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [copiedField, setCopiedField] = useState<'account' | 'content' | null>(null);

  if (!props.order) {
    return null;
  }

  const activeError = validationError ?? props.submitError;
  const refPlaceholder =
    props.manualInfo && props.manualInfo.suggestedBankTransferReference.length > 0
      ? props.manualInfo.suggestedBankTransferReference
      : t('wd_manual_ref_placeholder');

  const handleCopy = async (field: 'account' | 'content', value: string) => {
    if (!value || typeof navigator === 'undefined' || !navigator.clipboard) {
      return;
    }
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(field);
      window.setTimeout(() => {
        setCopiedField((current) => (current === field ? null : current));
      }, 2000);
    } catch {
      // Clipboard write may be unavailable in restricted contexts.
    }
  };

  const handleBillFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    setValidationError(null);
    const selected = event.target.files?.[0] ?? null;
    if (!selected) {
      return;
    }

    if (!ALLOWED_BILL_MIME_TYPES.has(selected.type.toLowerCase())) {
      setValidationError(t('wd_manual_bill_invalid_type_err'));
      event.target.value = '';
      return;
    }

    if (selected.size > MAX_BILL_SIZE_BYTES) {
      setValidationError(t('wd_manual_bill_upload_hint'));
      event.target.value = '';
      return;
    }

    setBillFile(selected);
    const reader = new FileReader();
    reader.addEventListener(
      'load',
      () => {
        if (typeof reader.result === 'string') {
          setBillPreviewUrl(reader.result);
        }
      },
      { once: true },
    );
    reader.readAsDataURL(selected);
  };

  const handleClearBillFile = () => {
    setBillFile(null);
    setBillPreviewUrl(null);
    setValidationError(null);
    setInputResetKey((prev) => prev + 1);
  };

  const handleSubmit = (event: React.SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!props.order) {
      return;
    }
    setValidationError(null);

    if (!billFile) {
      setValidationError(t('wd_manual_bill_required_err'));
      return;
    }

    props.onConfirmManualTransfer({
      id: props.order.id,
      file: billFile,
      bankTransferReference: trimToUndefined(bankTransferReference),
      note: trimToUndefined(note),
      expectedVersion: props.manualInfo?.version ?? props.order.version ?? undefined,
    });
  };

  const subtitleLabel = props.manualInfo
    ? `${props.manualInfo.withdrawalId} · ${formatAdminUserLabel(props.manualInfo)}`
    : `${props.order.withdrawalId} · ${formatAdminUserLabel(props.order)}`;

  return (
    <Modal
      isOpen
      size="lg"
      onClose={props.onClose}
      title={t('wd_manual_modal_title')}
      subtitle={subtitleLabel}
    >
      <form onSubmit={handleSubmit} className="flex flex-col gap-4 text-xs" noValidate>
        <Toast
          isOpen={activeError !== null}
          variant="error"
          title={t('common_error_title')}
          message={activeError ?? ''}
          onClose={() => {
            setValidationError(null);
            props.onDismissError?.();
          }}
        />

        {props.isLoadingInfo && (
          <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-[#E2DED6] bg-[#FAF8F4] px-4 py-10 text-center">
            <span className="h-7 w-7 animate-spin rounded-full border-2 border-[#0E7C6B] border-t-transparent" />
            <p className="text-xs font-semibold text-[#5B6170]">{t('wd_manual_qr_loading')}</p>
          </div>
        )}

        {!props.isLoadingInfo && props.infoError && (
          <div className="flex flex-col gap-3 rounded-2xl border border-[#F3C5BF] bg-[#FEF4F2] p-4">
            <p className="font-bold text-[#B42318]">{props.infoError}</p>
            <div>
              <Button
                type="button"
                variant="outline"
                size="sm"
                leftIcon={<AppIcon name="refresh" size={14} />}
                onClick={() => {
                  if (props.order) {
                    props.onRetryLoadInfo(props.order.id);
                  }
                }}
              >
                {t('common_retry')}
              </Button>
            </div>
          </div>
        )}

        {!props.isLoadingInfo && props.manualInfo && (
          <ManualTransferVietQrPanel
            info={props.manualInfo}
            copiedField={copiedField}
            onCopy={(field, value) => {
              void handleCopy(field, value);
            }}
          />
        )}

        <ManualTransferBillUploadBox
          inputResetKey={inputResetKey}
          billFile={billFile}
          billPreviewUrl={billPreviewUrl}
          onFileChange={handleBillFileChange}
          onClearFile={handleClearBillFile}
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="wd-manual-ref" className="mb-1 block text-xs font-bold text-[#1C1F26]">
              {t('wd_manual_ref_label')}
            </label>
            <input
              id="wd-manual-ref"
              type="text"
              value={bankTransferReference}
              onChange={(e) => {
                setBankTransferReference(e.target.value);
              }}
              placeholder={refPlaceholder}
              className="h-10 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-xs font-medium text-[#1C1F26]"
            />
          </div>

          <div>
            <label htmlFor="wd-manual-note" className="mb-1 block text-xs font-bold text-[#1C1F26]">
              {t('banks_field_note')}
            </label>
            <input
              id="wd-manual-note"
              type="text"
              value={note}
              onChange={(e) => {
                setNote(e.target.value);
              }}
              className="h-10 w-full rounded-xl border border-[#C9C5BD] bg-white px-3 text-xs font-medium text-[#1C1F26]"
            />
          </div>
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t border-[#E2DED6] pt-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={props.onClose}
            disabled={props.isSubmitting}
          >
            {t('common_cancel')}
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="sm"
            isLoading={props.isSubmitting}
            disabled={!props.manualInfo || !billFile || props.isLoadingInfo}
            leftIcon={<AppIcon name="upload" size={15} />}
          >
            {t('wd_manual_confirm_btn')}
          </Button>
        </div>
      </form>
    </Modal>
  );
};
