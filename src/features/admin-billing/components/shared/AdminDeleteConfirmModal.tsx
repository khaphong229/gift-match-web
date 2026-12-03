'use client';

/**
 * Hộp thoại xác nhận xóa dùng chung bắt buộc (`AdminDeleteConfirmModal`) cho toàn bộ phân hệ
 * Admin Billing & Gift Coin (`M09` & `M10`):
 * - Chặn tuyệt đối việc gọi thẳng `DELETE` API hay xóa dòng/xóa trắng danh sách nháp ngay khi bấm nút Xóa.
 * - Hiển thị rõ tên + mã định danh bản ghi và giải thích cơ chế `HARD_DELETED` vs `SOFT_DELETED` / `ARCHIVED`.
 */

import { useState } from 'react';
import { AppIcon } from '@/components/icons';
import { Badge, Button, InlineAlert, Modal, Toast } from '@/components/ui';
import {
  cancelAdminDeleteConfirm,
  clearAdminDeleteError,
  confirmAdminDelete,
} from '@/features/admin-billing/slices/adminBillingSlice';
import type { AdminDeleteConfirmTarget } from '@/features/admin-billing/types/adminCommon.types';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { useAdminBillingLabels } from '../../utils/useAdminBillingLabels';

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
      <div className="rounded-2xl border border-[#FDE8E1] bg-[#FDE8E1]/55 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-extrabold text-[#23272D]">
            {props.target.bankCode} — {props.target.bankName}
          </span>
          <Badge variant="error">BIN: {props.target.bankBin}</Badge>
        </div>
      </div>
    );
  }

  if (props.target.kind === 'REWARD_VIDEO') {
    return (
      <div className="rounded-2xl border border-[#FDE8E1] bg-[#FDE8E1]/55 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-extrabold text-[#23272D]">{props.target.title}</span>
          <Badge variant="neutral">#{props.target.videoId}</Badge>
        </div>
        <p className="mt-1.5 text-xs font-semibold text-[#7D828A]">
          {`Thời lượng: ${props.target.durationSeconds}s · Trạng thái hiện tại: ${labels.formatVideoStatus(props.target.status)}`}
        </p>
      </div>
    );
  }

  if (props.target.kind === 'LUCKY_SPIN_REWARD') {
    return (
      <div className="rounded-2xl border border-[#FDE8E1] bg-[#FDE8E1]/55 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-extrabold text-[#23272D]">{props.target.name}</span>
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
      <div className="rounded-2xl border border-[#FDE8E1] bg-[#FDE8E1]/55 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-extrabold text-[#23272D]">
            {props.target.codePrefix} — {props.target.title}
          </span>
          <Badge variant="neutral">#{props.target.id}</Badge>
        </div>
        <p className="mt-1.5 text-xs font-semibold text-[#7D828A]">
          {`Đã phát hành: ${props.target.issuedCount} · Tồn khả dụng: ${props.target.availableQuantity}`}
        </p>
      </div>
    );
  }

  if (props.target.kind === 'BULK_BANK_ROW') {
    return (
      <div className="rounded-2xl border border-[#FDE8E1] bg-[#FDE8E1]/55 p-4">
        <p className="text-sm font-extrabold text-[#23272D]">{props.target.label}</p>
      </div>
    );
  }

  if (props.target.kind === 'BULK_BANK_CLEAR') {
    return (
      <div className="rounded-2xl border border-[#FDE8E1] bg-[#FDE8E1]/55 p-4">
        <p className="text-sm font-extrabold text-[#23272D]">
          {`Xóa trắng toàn bộ ${props.target.rowCount} dòng ngân hàng nháp đang nhập`}
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[#FDE8E1] bg-[#FDE8E1]/55 p-4">
      <p className="text-sm font-extrabold text-[#23272D]">
        {`Xóa trắng toàn bộ ${props.target.codeCount} mã ưu đãi nháp trong ô nhập liệu`}
      </p>
    </div>
  );
};

/**
 * Renders the mandatory confirmation dialog gating every Admin delete or bulk-draft clear action.
 *
 * @param props - Optional handler executed when confirming local draft row/list removal.
 * @returns Controlled `Modal` connected to `state.adminBilling.deleteConfirmModal`.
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
    <Modal
      isOpen
      size="md"
      closeOnBackdrop={!isDeleting}
      onClose={handleClose}
      title={localDraft ? 'Xác nhận xóa dữ liệu nháp' : 'Xác nhận xóa bản ghi'}
      subtitle={
        localDraft
          ? 'Kiểm tra kỹ mục nháp bên dưới trước khi loại bỏ khỏi danh sách chuẩn bị nhập.'
          : 'Kiểm tra tên định danh bản ghi và nhập lý do kiểm toán trước khi xác nhận xóa.'
      }
      footer={
        <div className="flex flex-wrap items-center justify-end gap-2.5">
          <Button variant="outline" size="sm" disabled={isDeleting} onClick={handleClose}>
            Hủy
          </Button>
          <Button
            variant="danger"
            size="sm"
            disabled={isDeleting}
            isLoading={isDeleting}
            loadingText="Đang xóa..."
            leftIcon={<AppIcon name="trash" size={15} />}
            onClick={() => {
              void handleConfirm();
            }}
          >
            {usePermanentDelete ? 'Xóa vĩnh viễn' : 'Xác nhận xóa'}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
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
                : 'Nếu bản ghi chưa phát sinh giao dịch liên quan, hệ thống sẽ xóa vĩnh viễn. Nếu đã có lịch sử ủy quyền, phiên xem, lượt quay hoặc lượt đổi, hệ thống tự động chuyển sang lưu trữ mềm để bảo toàn sổ cái.'
            }
          />
        )}

        {supportsPermanentVoucherDelete && (
          <label className="flex cursor-pointer items-start gap-2.5 rounded-2xl border border-[#FDE8E1] bg-[#FEF2F2] px-3.5 py-3 text-xs text-[#23272D]">
            <input
              type="checkbox"
              disabled={isDeleting}
              checked={permanentVoucherDelete}
              onChange={(event) => {
                setPermanentVoucherDelete(event.target.checked);
              }}
              className="mt-0.5 h-4 w-4 shrink-0 accent-[#C83E3B]"
            />
            <span className="font-bold text-[#C83E3B]">
              Xóa vĩnh viễn voucher này khỏi hệ thống (xóa luôn kho mã và lịch sử đã phát hành/sử
              dụng)
            </span>
          </label>
        )}

        <Toast
          isOpen={Boolean(modalState.error)}
          variant="error"
          title="Không thể xóa bản ghi"
          message={modalState.error ?? ''}
          onClose={() => {
            dispatch(clearAdminDeleteError());
          }}
        />

        {!localDraft && (
          <div>
            <label
              htmlFor="admin-delete-reason"
              className="mb-1.5 block text-xs font-bold text-[#23272D]"
            >
              Lý do xóa phục vụ nhật ký kiểm toán (không bắt buộc)
            </label>
            <input
              id="admin-delete-reason"
              type="text"
              disabled={isDeleting}
              value={reason}
              onChange={(event) => {
                setReason(event.target.value);
              }}
              placeholder="Nhập lý do xóa..."
              className="h-10.5 w-full rounded-xl border border-[#ECE6DA] bg-white px-3.5 text-sm font-medium text-[#23272D] placeholder-[#7D828A] outline-none focus:border-[#EF6B5B]"
            />
          </div>
        )}
      </div>
    </Modal>
  );
};
