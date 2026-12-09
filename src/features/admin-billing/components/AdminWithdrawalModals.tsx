'use client';

/**
 * Các hộp thoại thuộc Mục 8 — Duyệt yêu cầu rút tiền User (`/admin/withdrawals`):
 * - `AdminApproveWithdrawalModal`: Xác nhận duyệt đơn `PENDING` (`POST /admin/withdrawals/:id/approve`),
 *   KHÔNG gửi `skipAutoPayout: true` để payOS chi hộ tự động ngay và xử lý riêng `PAYOS_PAYOUT_NOT_CONFIGURED`.
 * - `AdminRejectWithdrawalModal`: Xác nhận từ chối đơn `PENDING` (`POST /admin/withdrawals/:id/reject`),
 *   bắt buộc nhập `reason >= 3` ký tự và giải phóng `lockedCoin` về `availableCoin`.
 * - `AdminWithdrawalDetailModal`: Xem chi tiết tài chính, đối soát payOS và `timeline` bất biến.
 */

import Image from 'next/image';
import { useEffect, useState } from 'react';
import {
  ADMIN_INPUT_CLASS,
  AdminDetailList,
  AdminFormField,
  AdminFormSection,
} from '@/components/admin';
import { AppIcon } from '@/components/icons';
import { Badge, Button, CoinBadge, InlineAlert, Modal } from '@/components/ui';
import type {
  AdminApproveWithdrawalInput,
  AdminRejectWithdrawalInput,
  AdminWithdrawalItemDto,
} from '@/features/admin-billing/types/adminWithdrawalWalletReferral.types';
import { trimToUndefined } from '@/features/admin-billing/utils/adminFormParsers';
import { formatAdminUserLabel } from '@/features/admin-billing/utils/adminUserLabel';
import { useAdminBillingLabels } from '@/features/admin-billing/utils/useAdminBillingLabels';
import { formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import type {
  WithdrawalBankAccountSnapshotDto,
  WithdrawalTimelineEntryDto,
} from '@/features/wallet/types/withdrawal.types';
import {
  formatWithdrawalTimelineActionVi,
  formatWithdrawalTimelineNoteVi,
  resolveEffectiveWithdrawalPayoutMethod,
} from '@/features/wallet/utils/withdrawalTimelineVi';
import { axiosClient } from '@/libs/AxiosClient';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';
import {
  AdminApproveWithdrawalValidation,
  AdminRejectWithdrawalValidation,
} from '@/validations/AdminBillingValidation';

const APPROVE_WITHDRAWAL_FORM_ID = 'admin-approve-withdrawal-form';
const REJECT_WITHDRAWAL_FORM_ID = 'admin-reject-withdrawal-form';

/**
 * Formats beneficiary bank name/BIN and masked account safely.
 *
 * @param snapshot - Optional immutable bank account snapshot on a withdrawal order.
 * @returns Formatted summary line.
 */
const formatBeneficiaryLine = (snapshot: WithdrawalBankAccountSnapshotDto | null): string => {
  const bankLabel = snapshot?.bankName ?? snapshot?.bankBIN ?? snapshot?.bankBin ?? '—';
  return `${bankLabel} · ${snapshot?.maskedAccount ?? '—'}`;
};

/**
 * Renders the Approve Pending Withdrawal confirmation modal (`POST /admin/withdrawals/:id/approve`).
 *
 * @param props - Target withdrawal order, review status/error/errorCode, and approve submit callback.
 * @returns Approve confirmation modal.
 */
export const AdminApproveWithdrawalModal = (props: {
  order: AdminWithdrawalItemDto | null;
  isSubmitting: boolean;
  reviewError: string | null;
  reviewErrorCode: string | null;
  onClose: () => void;
  onDismissError?: () => void;
  onConfirmApprove: (input: AdminApproveWithdrawalInput) => void;
}) => {
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  if (!props.order) {
    return null;
  }

  const isPayosUnconfigured =
    props.reviewErrorCode?.toUpperCase().includes('PAYOS_PAYOUT_NOT_CONFIGURED') === true;
  const errorMessage = validationError ?? (isPayosUnconfigured ? null : props.reviewError);

  const handleSubmit = (event: React.SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!props.order) {
      return;
    }
    setValidationError(null);

    const parsed = AdminApproveWithdrawalValidation.safeParse({
      expectedStatus: 'PENDING',
      expectedVersion: props.order.version ?? undefined,
      reason: trimToUndefined(reason),
      note: trimToUndefined(note),
    });

    if (!parsed.success) {
      setValidationError(parsed.error.issues[0]?.message ?? 'Dữ liệu biểu mẫu chưa hợp lệ.');
      return;
    }

    props.onConfirmApprove({
      id: props.order.id,
      expectedStatus: parsed.data.expectedStatus,
      expectedVersion: parsed.data.expectedVersion,
      reason: parsed.data.reason,
      note: parsed.data.note,
    });
  };

  return (
    <Modal
      isOpen
      size="md"
      closeOnBackdrop={!props.isSubmitting}
      onClose={props.onClose}
      title="Duyệt yêu cầu & kích hoạt chi hộ payOS"
      subtitle={`${props.order.withdrawalId} · ${formatAdminUserLabel(props.order)}`}
      footer={
        <div className="flex items-center justify-end gap-2.5">
          <Button variant="outline" size="sm" onClick={props.onClose} disabled={props.isSubmitting}>
            Hủy
          </Button>
          <Button
            type="submit"
            form={APPROVE_WITHDRAWAL_FORM_ID}
            variant="primary"
            size="sm"
            isLoading={props.isSubmitting}
            leftIcon={<AppIcon name="check" size={15} />}
          >
            Xác nhận duyệt & chi trả
          </Button>
        </div>
      }
    >
      <form
        id={APPROVE_WITHDRAWAL_FORM_ID}
        onSubmit={handleSubmit}
        className="flex flex-col gap-4"
        noValidate
      >
        {isPayosUnconfigured && (
          <InlineAlert
            variant="warning"
            title="Chưa cấu hình cổng chi hộ payOS"
            message="Máy chủ chưa cấu hình thông tin kết nối chi hộ tự động payOS. Vui lòng hoàn tất cấu hình cổng chi hộ trước khi duyệt đơn."
          />
        )}

        {errorMessage && (
          <InlineAlert
            variant="error"
            title="Thao tác không thành công"
            message={errorMessage}
            onClose={() => {
              setValidationError(null);
              props.onDismissError?.();
            }}
          />
        )}

        <div className="space-y-2 rounded-gm-tile border border-gm-primary/30 bg-gm-primary-soft/60 p-4 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-gm-ink-muted">Số xu rút</span>
            <CoinBadge amount={props.order.coinAmount} size="sm" />
          </div>
          <div className="flex items-center justify-between">
            <span className="font-semibold text-gm-ink-muted">Thực nhận VND</span>
            <span className="text-sm font-bold text-gm-primary tabular-nums">
              {formatCurrencyVnd(props.order.netVnd)}
            </span>
          </div>
          <div className="flex items-center justify-between border-t border-gm-outline pt-2">
            <span className="font-semibold text-gm-ink-muted">Tài khoản thụ hưởng</span>
            <span className="font-semibold text-gm-ink">
              {formatBeneficiaryLine(props.order.bankAccountSnapshot)}
            </span>
          </div>
        </div>

        <AdminFormSection title="Thông tin phê duyệt">
          <AdminFormField
            id="wd-app-reason"
            label="Lý do thay đổi (nhật ký kiểm toán)"
            className="sm:col-span-2"
          >
            <input
              id="wd-app-reason"
              type="text"
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
              }}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminFormField>

          <AdminFormField id="wd-app-note" label="Ghi chú quản trị" className="sm:col-span-2">
            <input
              id="wd-app-note"
              type="text"
              value={note}
              onChange={(e) => {
                setNote(e.target.value);
              }}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminFormField>
        </AdminFormSection>
      </form>
    </Modal>
  );
};

/**
 * Renders the Reject Pending Withdrawal modal (`POST /admin/withdrawals/:id/reject`),
 * requiring a mandatory `reason` (`>= 3` characters).
 *
 * @param props - Target withdrawal order, review status/error, and reject submit callback.
 * @returns Reject confirmation modal.
 */
export const AdminRejectWithdrawalModal = (props: {
  order: AdminWithdrawalItemDto | null;
  isSubmitting: boolean;
  reviewError: string | null;
  onClose: () => void;
  onDismissError?: () => void;
  onConfirmReject: (input: AdminRejectWithdrawalInput) => void;
}) => {
  const [reason, setReason] = useState('');
  const [note, setNote] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);

  if (!props.order) {
    return null;
  }

  const alertMessage = validationError ?? props.reviewError;

  const handleSubmit = (event: React.SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!props.order) {
      return;
    }
    setValidationError(null);

    const parsed = AdminRejectWithdrawalValidation.safeParse({
      expectedStatus: 'PENDING',
      expectedVersion: props.order.version ?? undefined,
      reason: reason.trim(),
      note: trimToUndefined(note),
    });

    if (!parsed.success) {
      setValidationError(parsed.error.issues[0]?.message ?? 'Dữ liệu biểu mẫu chưa hợp lệ.');
      return;
    }

    props.onConfirmReject({
      id: props.order.id,
      expectedStatus: parsed.data.expectedStatus,
      expectedVersion: parsed.data.expectedVersion,
      reason: parsed.data.reason,
      note: parsed.data.note,
    });
  };

  return (
    <Modal
      isOpen
      size="md"
      closeOnBackdrop={!props.isSubmitting}
      onClose={props.onClose}
      title="Từ chối yêu cầu rút tiền"
      subtitle={`${props.order.withdrawalId} · ${formatAdminUserLabel(props.order)}`}
      footer={
        <div className="flex items-center justify-end gap-2.5">
          <Button variant="outline" size="sm" onClick={props.onClose} disabled={props.isSubmitting}>
            Hủy
          </Button>
          <Button
            type="submit"
            form={REJECT_WITHDRAWAL_FORM_ID}
            variant="danger"
            size="sm"
            isLoading={props.isSubmitting}
          >
            Từ chối & hoàn xu
          </Button>
        </div>
      }
    >
      <form
        id={REJECT_WITHDRAWAL_FORM_ID}
        onSubmit={handleSubmit}
        className="flex flex-col gap-4"
        noValidate
      >
        {alertMessage && (
          <InlineAlert
            variant="error"
            title="Thao tác không thành công"
            message={alertMessage}
            onClose={() => {
              setValidationError(null);
              props.onDismissError?.();
            }}
          />
        )}

        <InlineAlert
          variant="warning"
          title="Hoàn trả xu tạm khóa về ví người dùng"
          message={`Khi từ chối, ${props.order.coinAmount} xu đang tạm khóa sẽ được giải phóng ngay về số dư khả dụng của người dùng.`}
        />

        <AdminFormSection title="Thông tin từ chối">
          <AdminFormField
            id="wd-rej-reason"
            label="Lý do từ chối (tối thiểu 3 ký tự)"
            required
            className="sm:col-span-2"
          >
            <textarea
              id="wd-rej-reason"
              rows={3}
              value={reason}
              onChange={(e) => {
                setReason(e.target.value);
              }}
              placeholder="Nhập rõ lý do từ chối để thông báo cho người dùng..."
              className={`${ADMIN_INPUT_CLASS} h-auto py-2.5`}
            />
          </AdminFormField>

          <AdminFormField id="wd-rej-note" label="Ghi chú quản trị" className="sm:col-span-2">
            <input
              id="wd-rej-note"
              type="text"
              value={note}
              onChange={(e) => {
                setNote(e.target.value);
              }}
              className={ADMIN_INPUT_CLASS}
            />
          </AdminFormField>
        </AdminFormSection>
      </form>
    </Modal>
  );
};

/**
 * Resolves the dot & badge styling for an Admin withdrawal timeline milestone.
 *
 * @param status - Milestone status string.
 * @param isLatest - Whether this milestone is the latest entry.
 * @returns Dot classes and UI badge variant.
 */
const resolveAdminTimelineStyle = (
  status: string,
  isLatest: boolean,
): { dotClass: string; badgeVariant: 'success' | 'warning' | 'error' | 'primary' | 'neutral' } => {
  const upper = status.trim().toUpperCase();
  if (upper === 'PAID') {
    return { dotClass: 'bg-gm-success ring-gm-success-soft', badgeVariant: 'success' };
  }
  if (upper === 'FAILED' || upper === 'REJECTED' || upper === 'AUTO_REJECTED') {
    return { dotClass: 'bg-gm-error ring-gm-error-soft', badgeVariant: 'error' };
  }
  if (upper === 'PROCESSING_PAYOUT' || upper === 'APPROVED') {
    return { dotClass: 'bg-gm-warning ring-gm-coin-soft', badgeVariant: 'warning' };
  }
  if (isLatest) {
    return { dotClass: 'bg-gm-primary ring-gm-primary-soft', badgeVariant: 'primary' };
  }
  return { dotClass: 'bg-gm-ink-muted ring-gm-canvas', badgeVariant: 'neutral' };
};

/**
 * Resolves the effective payout method, badge label, and Admin-only bill image URL for a withdrawal order.
 *
 * @param order - Target withdrawal order.
 * @param autoLabel - Localized auto payOS label.
 * @param manualLabel - Localized manual transfer label.
 * @returns Resolved payout method, badge text, and optional bill image URL.
 */
const resolveAdminOrderPayoutMeta = (
  order: AdminWithdrawalItemDto,
  autoLabel: string,
  manualLabel: string,
) => {
  const effectiveMethod = resolveEffectiveWithdrawalPayoutMethod({
    payoutMethod: order.payoutMethod,
    provider: order.payoutTransaction?.provider,
    timeline: order.timeline,
  });
  let methodLabel: string | null = order.payoutMethodLabel ?? null;
  if (!methodLabel && effectiveMethod === 'AUTO') {
    methodLabel = autoLabel;
  } else if (!methodLabel && effectiveMethod === 'MANUAL') {
    methodLabel = manualLabel;
  }
  const evidenceBillUrl =
    order.payoutEvidence && typeof order.payoutEvidence.billImageUrl === 'string'
      ? order.payoutEvidence.billImageUrl
      : null;
  return {
    effectiveMethod,
    methodLabel,
    billImageUrl: order.billImageUrl ?? evidenceBillUrl,
  };
};

const PROTECTED_ADMIN_BILL_PATH_MARKER = '/api/v1/admin/withdrawals/bills/';

const extractProtectedAdminBillPath = (rawUrl: string): string | null => {
  const markerIndex = rawUrl.indexOf(PROTECTED_ADMIN_BILL_PATH_MARKER);
  if (markerIndex === -1) {
    return null;
  }
  const assetName = rawUrl.slice(markerIndex + PROTECTED_ADMIN_BILL_PATH_MARKER.length).trim();
  return assetName ? `/admin/withdrawals/bills/${assetName}` : null;
};

type ProtectedBillAssetState = {
  path: string;
  url: string | null;
  failed: boolean;
};

/**
 * Renders the preview body (error, image link, or loading message) for `AdminWithdrawalBillCard`.
 *
 * @param props - Load error flag, resolved image URL, and link destination.
 * @returns Preview content inside the bill card.
 */
const AdminWithdrawalBillPreview = (props: {
  loadError: boolean;
  resolvedUrl: string | null;
  effectiveHref: string;
}) => {
  if (props.loadError) {
    return (
      <p className="text-xs text-gm-error">
        Không thể tải ảnh hóa đơn chuyển khoản nội bộ. Vui lòng thử lại.
      </p>
    );
  }

  if (props.resolvedUrl) {
    return (
      <a href={props.effectiveHref} target="_blank" rel="noreferrer" className="block">
        <Image
          src={props.resolvedUrl}
          alt="Hình ảnh bill đã chuyển khoản (lưu trữ nội bộ Admin)"
          width={480}
          height={288}
          unoptimized
          className="max-h-72 w-auto rounded-xl border border-gm-outline bg-gm-surface object-contain shadow-gm-card-sm"
        />
      </a>
    );
  }

  return <p className="text-xs text-gm-ink-muted">Đang tải ảnh hóa đơn nội bộ...</p>;
};

/**
 * Renders the Admin-only manual transfer bill/receipt image card inside `AdminWithdrawalDetailModal`.
 * Supports both direct Cloudinary HTTPS URLs and Admin-authenticated local fallback bill routes.
 *
 * @param props - Uploaded bill image URL stored internally for Admin audit.
 * @returns Bill image preview card with full-size link.
 */
const AdminWithdrawalBillCard = (props: { billImageUrl: string }) => {
  const protectedPath = extractProtectedAdminBillPath(props.billImageUrl);
  const [protectedAsset, setProtectedAsset] = useState<ProtectedBillAssetState | null>(null);

  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | null = null;

    const loadProtectedBill = async (targetPath: string) => {
      try {
        const response = await axiosClient.get<Blob>(targetPath, { responseType: 'blob' });
        if (cancelled) {
          return;
        }
        if (response.data instanceof Blob) {
          objectUrl = URL.createObjectURL(response.data);
          setProtectedAsset({ path: targetPath, url: objectUrl, failed: false });
        } else {
          setProtectedAsset({ path: targetPath, url: null, failed: true });
        }
      } catch {
        if (!cancelled) {
          setProtectedAsset({ path: targetPath, url: null, failed: true });
        }
      }
    };

    if (protectedPath) {
      void loadProtectedBill(protectedPath);
    }

    return () => {
      cancelled = true;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [protectedPath]);

  const matchingAsset =
    protectedPath && protectedAsset?.path === protectedPath ? protectedAsset : null;
  const resolvedUrl = protectedPath ? (matchingAsset?.url ?? null) : props.billImageUrl;
  const loadError = protectedPath !== null && Boolean(matchingAsset?.failed);
  const effectiveHref = resolvedUrl ?? props.billImageUrl;

  return (
    <section className="rounded-gm-tile border border-gm-outline bg-gm-canvas p-4">
      <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold text-gm-ink">
          Hình ảnh bill đã chuyển khoản (lưu trữ nội bộ Admin)
        </p>
        {resolvedUrl && (
          <a
            href={effectiveHref}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 rounded-full border border-gm-primary/30 bg-gm-surface px-2.5 py-1 text-xs font-semibold text-gm-primary-ink transition-colors hover:bg-gm-primary-soft"
          >
            <AppIcon name="image" size={12} />
            Mở ảnh gốc
          </a>
        )}
      </div>
      <AdminWithdrawalBillPreview
        loadError={loadError}
        resolvedUrl={resolvedUrl}
        effectiveHref={effectiveHref}
      />
    </section>
  );
};

/**
 * Extracts formatted beneficiary and payout reconciliation display strings for an Admin withdrawal order.
 *
 * @param order - Detailed withdrawal order DTO.
 * @returns Normalized beneficiary and payout reference fields.
 */
const resolvePayoutCardDisplay = (order: AdminWithdrawalItemDto) => {
  const snap = order.bankAccountSnapshot;
  const tx = order.payoutTransaction;
  return {
    bankName: snap?.bankName ?? '—',
    bankBin: snap?.bankBIN ?? snap?.bankBin ?? '—',
    maskedAccount: snap?.maskedAccount ?? '—',
    accountName: snap?.accountName ?? '—',
    transferRef:
      tx?.bankTransferReference ?? tx?.providerTxId ?? order.bankTransferReference ?? '—',
  };
};

/**
 * Renders the Vietnamese vertical stepper audit timeline inside `AdminWithdrawalDetailModal`.
 *
 * @param props - Chronological timeline entries for the withdrawal order.
 * @returns Styled Vietnamese audit timeline list.
 */
const AdminWithdrawalTimelineSection = (props: { timeline: WithdrawalTimelineEntryDto[] }) => {
  const labels = useAdminBillingLabels();

  if (props.timeline.length === 0) {
    return null;
  }

  return (
    <section>
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <h3 className="text-xs font-semibold text-gm-ink-muted">Nhật ký tiến trình xử lý</h3>
        <Badge variant="neutral">{props.timeline.length}</Badge>
      </div>
      <ol className="space-y-3 rounded-gm-tile border border-gm-outline bg-gm-canvas p-4">
        {props.timeline.map((entry, idx) => {
          const isLatest = idx === props.timeline.length - 1;
          const visual = resolveAdminTimelineStyle(entry.status, isLatest);
          const titleText = formatWithdrawalTimelineActionVi(entry);
          const noteText = formatWithdrawalTimelineNoteVi(entry.note);

          return (
            <li key={`${entry.status}-${entry.at}-${String(idx)}`} className="relative flex gap-3">
              <div className="flex flex-col items-center pt-1">
                <span className={`flex h-3 w-3 shrink-0 rounded-full ring-4 ${visual.dotClass}`} />
                {!isLatest && <span className="mt-1.5 w-0.5 flex-1 rounded-full bg-gm-outline" />}
              </div>

              <div
                className={`min-w-0 flex-1 rounded-xl border px-3.5 py-2.5 ${
                  isLatest
                    ? 'border-gm-primary/35 bg-gm-surface shadow-gm-card-sm'
                    : 'border-gm-outline bg-gm-surface/80'
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge variant={visual.badgeVariant}>
                      {labels.formatWithdrawalStatus(entry.status)}
                    </Badge>
                    <span className="text-xs font-semibold text-gm-ink">{titleText}</span>
                  </div>
                  <span className="rounded-full bg-gm-canvas px-2.5 py-0.5 text-xs font-medium text-gm-ink-muted ring-1 ring-gm-outline">
                    {formatDateTimeVi(entry.at)}
                  </span>
                </div>
                {noteText && (
                  <p className="mt-1.5 text-xs leading-relaxed font-medium text-gm-ink-muted">
                    {noteText}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
};

/**
 * Renders the Withdrawal Order Detail & Timeline modal (`GET /admin/withdrawals/:id`).
 *
 * @param props - Detailed withdrawal order DTO and close handler.
 * @returns Withdrawal detail & chronological audit timeline modal.
 */
export const AdminWithdrawalDetailModal = (props: {
  order: AdminWithdrawalItemDto | null;
  onClose: () => void;
}) => {
  const labels = useAdminBillingLabels();
  const payoutMeta = props.order
    ? resolveAdminOrderPayoutMeta(props.order, 'Tự động (payOS)', 'Thủ công')
    : null;
  const payoutDisplay = props.order ? resolvePayoutCardDisplay(props.order) : null;

  return (
    <Modal
      isOpen={Boolean(props.order)}
      size="lg"
      onClose={props.onClose}
      title="Chi tiết đối soát & tiến trình đơn rút tiền"
      subtitle={
        props.order ? `${props.order.withdrawalId} · ${formatAdminUserLabel(props.order)}` : ''
      }
      footer={
        <div className="flex items-center justify-end">
          <Button variant="secondary" size="sm" onClick={props.onClose}>
            Đóng
          </Button>
        </div>
      }
    >
      {props.order && payoutMeta && payoutDisplay && (
        <div className="flex flex-col gap-5">
          <AdminDetailList
            title="Thông tin tài chính"
            fields={[
              {
                label: 'Số xu rút',
                value: <CoinBadge amount={props.order.coinAmount} size="sm" />,
              },
              {
                label: 'Thành tiền trước phí',
                value: (
                  <span className="tabular-nums">{formatCurrencyVnd(props.order.grossVnd)}</span>
                ),
              },
              {
                label: 'Phí khấu trừ',
                value: (
                  <span className="text-gm-error tabular-nums">
                    {formatCurrencyVnd(props.order.feeVnd)}
                  </span>
                ),
              },
              {
                label: 'Thực nhận VND',
                value: (
                  <span className="font-bold text-gm-primary tabular-nums">
                    {formatCurrencyVnd(props.order.netVnd)}
                  </span>
                ),
              },
            ]}
          />

          <AdminDetailList
            title="Tài khoản thụ hưởng & chi hộ"
            fields={[
              {
                label: 'Ngân hàng thụ hưởng',
                value: `${payoutDisplay.bankName} (BIN: ${payoutDisplay.bankBin})`,
              },
              {
                label: 'Số tài khoản & chủ tài khoản',
                value: (
                  <span className="font-mono">
                    {payoutDisplay.maskedAccount} · {payoutDisplay.accountName}
                  </span>
                ),
              },
              {
                label: 'Phương thức chi hộ',
                value: payoutMeta.methodLabel ? (
                  <Badge variant={payoutMeta.effectiveMethod === 'MANUAL' ? 'primary' : 'neutral'}>
                    {payoutMeta.methodLabel}
                  </Badge>
                ) : (
                  '—'
                ),
              },
              {
                label: 'Giao dịch chi hộ payOS',
                value: props.order.payoutTransaction ? (
                  <div className="space-y-0.5 text-xs">
                    <p className="font-semibold text-gm-ink">
                      {payoutMeta.methodLabel ?? props.order.payoutTransaction.provider} ·{' '}
                      {labels.formatWithdrawalStatus(props.order.payoutTransaction.status)}
                    </p>
                    <p className="font-mono font-medium text-gm-ink-muted">
                      Mã TC: {payoutDisplay.transferRef}
                    </p>
                    {props.order.payoutTransaction.errorMessage && (
                      <p className="font-medium text-gm-error">
                        {props.order.payoutTransaction.errorMessage}
                      </p>
                    )}
                  </div>
                ) : (
                  <span className="text-gm-ink-muted">{payoutMeta.methodLabel ?? '—'}</span>
                ),
              },
            ]}
          />

          {payoutMeta.billImageUrl && (
            <AdminWithdrawalBillCard billImageUrl={payoutMeta.billImageUrl} />
          )}

          {props.order.status === 'FAILED' && !props.order.coinLocked && (
            <InlineAlert
              variant="success"
              title="Đã tự động hoàn xu do chi hộ thất bại"
              message={`Chi hộ payOS thất bại nên hệ thống đã tự động mở khóa và hoàn lại ${props.order.coinAmount} xu về số dư khả dụng của người dùng.`}
            />
          )}

          <AdminWithdrawalTimelineSection timeline={props.order.timeline} />
        </div>
      )}
    </Modal>
  );
};
