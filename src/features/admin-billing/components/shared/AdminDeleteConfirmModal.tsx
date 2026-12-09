'use client';

/**
 * Hộp thoại xác nhận xóa dùng chung bắt buộc (`AdminDeleteConfirmModal`) cho toàn bộ phân hệ
 * Admin Billing & Gift Coin (`M09` & `M10`), bọc trực tiếp trên `AdminConfirmDialog` của `@/components/admin`.
 */

import { useState } from 'react';
import { ADMIN_INPUT_CLASS, AdminConfirmDialog, AdminFormField } from '@/components/admin';
import { Badge, InlineAlert } from '@/components/ui';
import {
  cancelAdminDeleteConfirm,
  clearAdminDeleteError,
  confirmAdminDelete,
} from '@/features/admin-billing/slices/adminBillingSlice';
import type { AdminDeleteConfirmTarget } from '@/features/admin-billing/types/adminCommon.types';
import { useAdminBillingLabels } from '@/features/admin-billing/utils/useAdminBillingLabels';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';

/**
 * Checks whether a deletion target is a local bulk-draft operation rather than an API `DELETE`.
 *
 * @param target - Active deletion target.
 * @returns `true` when deleting/clearing local draft rows.
 */
const isLocalDraftTarget = (target: AdminDeleteConfirmTarget): boolean =>
  target.kind === 'BULK_BANK_ROW' ||
  target.kind === 'BULK_BANK_CLEAR' ||
  target.kind === 'VOUCHER_IMPORT_CLEAR';

/**
 * Renders the entity summary card inside `AdminDeleteConfirmModal`.
 *
 * @param props - Active deletion target.
 * @returns Highlighted identifier summary block.
 */
const DeleteTargetSummaryBox = (props: { target: AdminDeleteConfirmTarget }) => {
  const labels = useAdminBillingLabels();

  if (props.target.kind === 'BANK') {
    return (
      <div className="rounded-gm-tile border border-gm-primary-soft bg-gm-primary-soft/55 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-semibold text-gm-ink">
            {props.target.bankCode} — {props.target.bankName}
          </span>
          <Badge variant="error">BIN: {props.target.bankBin}</Badge>
        </div>
      </div>
    );
  }

  if (props.target.kind === 'REWARD_VIDEO') {
    return (
      <div className="rounded-gm-tile border border-gm-primary-soft bg-gm-primary-soft/55 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-semibold text-gm-ink">{props.target.title}</span>
          <Badge variant="neutral">#{props.target.videoId}</Badge>
        </div>
        <p className="mt-1.5 text-xs font-medium text-gm-ink-muted">
          {`Thời lượng: ${props.target.durationSeconds}s · Trạng thái hiện tại: ${labels.formatVideoStatus(props.target.status)}`}
        </p>
      </div>
    );
  }

  if (props.target.kind === 'LUCKY_SPIN_REWARD') {
    return (
      <div className="rounded-gm-tile border border-gm-primary-soft bg-gm-primary-soft/55 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-semibold text-gm-ink">{props.target.name}</span>
          <Badge variant="warning">
            {labels.formatSpinRewardType(props.target.rewardType)} ·{' '}
            {props.target.normalizedProbabilityPct}%
          </Badge>
        </div>
      </div>
    );
  }

  if (props.target.kind === 'VOUCHER') {
    return (
      <div className="rounded-gm-tile border border-gm-primary-soft bg-gm-primary-soft/55 p-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-semibold text-gm-ink">
            {props.target.codePrefix} — {props.target.title}
          </span>
          <Badge variant="neutral">#{props.target.id}</Badge>
        </div>
        <p className="mt-1.5 text-xs font-medium text-gm-ink-muted">
          {`Đã phát hành: ${props.target.issuedCount} · Tồn khả dụng: ${props.target.availableQuantity}`}
        </p>
      </div>
    );
  }

  if (props.target.kind === 'BULK_BANK_ROW') {
    return (
      <div className="rounded-gm-tile border border-gm-primary-soft bg-gm-primary-soft/55 p-3.5">
        <p className="text-sm font-semibold text-gm-ink">{props.target.label}</p>
      </div>
    );
  }

  if (props.target.kind === 'BULK_BANK_CLEAR') {
    return (
      <div className="rounded-gm-tile border border-gm-primary-soft bg-gm-primary-soft/55 p-3.5">
        <p className="text-sm font-semibold text-gm-ink">
          {`Xóa trắng toàn bộ ${props.target.rowCount} dòng ngân hàng nháp đang nhập`}
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-gm-tile border border-gm-primary-soft bg-gm-primary-soft/55 p-3.5">
      <p className="text-sm font-semibold text-gm-ink">
        {`Xóa trắng toàn bộ ${props.target.codeCount} mã ưu đãi nháp trong ô nhập liệu`}
      </p>
    </div>
  );
};

/**
 * Renders the mandatory confirmation dialog gating every Admin delete or bulk-draft clear action.
 *
 * @param props - Optional handler executed when confirming local draft row/list removal.
 * @returns Controlled `AdminConfirmDialog` connected to `state.adminBilling.deleteConfirmModal`.
 */
export const AdminDeleteConfirmModal = (props: {
  onConfirmLocalDraft?: (target: AdminDeleteConfirmTarget) => void;
}) => {
  const dispatch = useAppDispatch();
  const modalState = useAppSelector((state) => state.adminBilling.deleteConfirmModal);
  const [reason, setReason] = useState('');
  const [permanentVoucherDelete, setPermanentVoucherDelete] = useState(false);

  const { target } = modalState;
  if (!target) {
    return null;
  }

  const isDeleting = modalState.status === 'loading';
  const localDraft = isLocalDraftTarget(target);
  const supportsPermanentVoucherDelete = target.kind === 'VOUCHER';
  const usePermanentDelete = supportsPermanentVoucherDelete && permanentVoucherDelete;

  const handleClose = () => {
    if (isDeleting) {
      return;
    }
    setReason('');
    setPermanentVoucherDelete(false);
    dispatch(cancelAdminDeleteConfirm());
  };

  const handleConfirm = async () => {
    if (localDraft) {
      props.onConfirmLocalDraft?.(target);
      setReason('');
      setPermanentVoucherDelete(false);
      dispatch(cancelAdminDeleteConfirm());
      return;
    }

    const action = await dispatch(
      confirmAdminDelete({
        reason,
        ...(usePermanentDelete ? { permanent: true } : {}),
      }),
    );
    if (action.meta.requestStatus === 'fulfilled') {
      setReason('');
      setPermanentVoucherDelete(false);
    }
  };

  return (
    <AdminConfirmDialog
      isOpen
      size="md"
      tone="danger"
      icon="trash"
      title={localDraft ? 'Xác nhận xóa dữ liệu nháp' : 'Xác nhận xóa bản ghi'}
      subtitle={
        localDraft
          ? 'Kiểm tra kỹ mục nháp bên dưới trước khi loại bỏ khỏi danh sách chuẩn bị nhập.'
          : 'Kiểm tra tên định danh bản ghi và nhập lý do kiểm toán trước khi xác nhận xóa.'
      }
      cancelLabel="Hủy"
      confirmLabel={usePermanentDelete ? 'Xóa vĩnh viễn' : 'Xác nhận xóa'}
      isSubmitting={isDeleting}
      onCancel={handleClose}
      onConfirm={() => {
        void handleConfirm();
      }}
    >
      <div className="flex flex-col gap-3.5">
        <DeleteTargetSummaryBox target={target} />

        {!localDraft && (
          <InlineAlert
            variant={usePermanentDelete ? 'error' : 'warning'}
            title={
              usePermanentDelete
                ? 'Cảnh báo xóa vĩnh viễn không thể khôi phục'
                : 'Cơ chế xóa an toàn bảo toàn đối soát'
            }
            message={
              usePermanentDelete
                ? 'Toàn bộ bản ghi voucher, kho mã ưu đãi và lịch sử phát hành/đổi của voucher này sẽ bị xóa vĩnh viễn khỏi cơ sở dữ liệu (không thể hoàn tác). Voucher đang gắn ô Vòng quay may mắn cần gỡ khỏi vòng quay trước.'
                : 'Nếu bản ghi chưa phát sinh giao dịch liên quan, hệ thống sẽ xóa vĩnh viễn. Nếu đã có lịch sử ủy quyền, phiên xem, lượt quay hoặc lượt đổi, hệ thống tự động chuyển sang trạng thái lưu trữ để bảo toàn dữ liệu đối soát.'
            }
          />
        )}

        {supportsPermanentVoucherDelete && (
          <label className="flex cursor-pointer items-start gap-2.5 rounded-gm-tile border border-gm-primary-soft bg-gm-error-soft px-3.5 py-3 text-xs text-gm-ink">
            <input
              type="checkbox"
              disabled={isDeleting}
              checked={permanentVoucherDelete}
              onChange={(event) => {
                setPermanentVoucherDelete(event.target.checked);
              }}
              className="mt-0.5 h-4 w-4 shrink-0 accent-gm-error"
            />
            <span className="font-semibold text-gm-error">
              Xóa vĩnh viễn voucher này khỏi hệ thống (xóa luôn kho mã và lịch sử đã phát hành/sử
              dụng)
            </span>
          </label>
        )}

        {modalState.error && (
          <InlineAlert
            variant="error"
            title="Không thể xóa bản ghi"
            message={modalState.error}
            onClose={() => {
              dispatch(clearAdminDeleteError());
            }}
          />
        )}

        {!localDraft && (
          <AdminFormField
            id="admin-delete-reason"
            label="Lý do xóa phục vụ nhật ký kiểm toán (không bắt buộc)"
          >
            <input
              id="admin-delete-reason"
              type="text"
              disabled={isDeleting}
              value={reason}
              onChange={(event) => {
                setReason(event.target.value);
              }}
              placeholder="Nhập lý do xóa..."
              className={ADMIN_INPUT_CLASS}
            />
          </AdminFormField>
        )}
      </div>
    </AdminConfirmDialog>
  );
};
