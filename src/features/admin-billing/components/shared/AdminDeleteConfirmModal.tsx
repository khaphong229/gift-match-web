'use client';

/**
 * Hộp thoại xác nhận xóa dùng chung bắt buộc (`AdminDeleteConfirmModal`) cho toàn bộ phân hệ
 * Admin Billing & Gift Coin (`M09` & `M10`):
 * - Chặn tuyệt đối việc gọi thẳng `DELETE` API hay xóa dòng/xóa trắng danh sách nháp ngay khi bấm nút Xóa.
 * - Hiển thị rõ tên + mã định danh bản ghi và giải thích cơ chế `HARD_DELETED` vs `SOFT_DELETED` / `ARCHIVED`.
 */

import { useTranslations } from 'next-intl';
import { useState } from 'react';
import { AppIcon } from '@/components/icons';
import { Badge, Button, InlineAlert, Modal } from '@/components/ui';
import {
  cancelAdminDeleteConfirm,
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
  const t = useTranslations('AdminBilling');
  const labels = useAdminBillingLabels();

  if (props.target.kind === 'BANK') {
    return (
      <div className="rounded-2xl border border-[#F2C6BD] bg-[#FCE8E2]/55 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-extrabold text-[#1C1F26]">
            {props.target.bankCode} — {props.target.bankName}
          </span>
          <Badge variant="error">BIN: {props.target.bankBin}</Badge>
        </div>
        <p className="mt-1.5 text-xs font-semibold text-[#5B6170]">
          {t('del_bank_mandates_meta', { count: props.target.activeMandateCount })}
        </p>
      </div>
    );
  }

  if (props.target.kind === 'REWARD_VIDEO') {
    return (
      <div className="rounded-2xl border border-[#F2C6BD] bg-[#FCE8E2]/55 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-extrabold text-[#1C1F26]">{props.target.title}</span>
          <Badge variant="neutral">#{props.target.videoId}</Badge>
        </div>
        <p className="mt-1.5 text-xs font-semibold text-[#5B6170]">
          {t('del_video_meta', {
            seconds: props.target.durationSeconds,
            status: labels.formatVideoStatus(props.target.status),
          })}
        </p>
      </div>
    );
  }

  if (props.target.kind === 'LUCKY_SPIN_REWARD') {
    return (
      <div className="rounded-2xl border border-[#F2C6BD] bg-[#FCE8E2]/55 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-extrabold text-[#1C1F26]">{props.target.name}</span>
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
      <div className="rounded-2xl border border-[#F2C6BD] bg-[#FCE8E2]/55 p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-extrabold text-[#1C1F26]">
            {props.target.codePrefix} — {props.target.title}
          </span>
          <Badge variant="neutral">#{props.target.id}</Badge>
        </div>
        <p className="mt-1.5 text-xs font-semibold text-[#5B6170]">
          {t('del_voucher_meta', {
            issued: props.target.issuedCount,
            available: props.target.availableQuantity,
          })}
        </p>
      </div>
    );
  }

  if (props.target.kind === 'BULK_BANK_ROW') {
    return (
      <div className="rounded-2xl border border-[#F2C6BD] bg-[#FCE8E2]/55 p-4">
        <p className="text-sm font-extrabold text-[#1C1F26]">{props.target.label}</p>
      </div>
    );
  }

  if (props.target.kind === 'BULK_BANK_CLEAR') {
    return (
      <div className="rounded-2xl border border-[#F2C6BD] bg-[#FCE8E2]/55 p-4">
        <p className="text-sm font-extrabold text-[#1C1F26]">
          {t('del_bulk_bank_clear_summary', { count: props.target.rowCount })}
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-2xl border border-[#F2C6BD] bg-[#FCE8E2]/55 p-4">
      <p className="text-sm font-extrabold text-[#1C1F26]">
        {t('del_voucher_import_clear_summary', { count: props.target.codeCount })}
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
  const t = useTranslations('AdminBilling');
  const dispatch = useAppDispatch();
  const modalState = useAppSelector((state) => state.adminBilling.deleteConfirmModal);
  const [reason, setReason] = useState('');

  const { target } = modalState;
  if (!target) {
    return null;
  }

  const isDeleting = modalState.status === 'loading';
  const localDraft = isLocalDraftTarget(target);

  const handleClose = () => {
    if (isDeleting) {
      return;
    }
    setReason('');
    dispatch(cancelAdminDeleteConfirm());
  };

  const handleConfirm = async () => {
    if (localDraft) {
      props.onConfirmLocalDraft?.(target);
      setReason('');
      dispatch(cancelAdminDeleteConfirm());
      return;
    }

    const action = await dispatch(confirmAdminDelete({ reason }));
    if (action.meta.requestStatus === 'fulfilled') {
      setReason('');
    }
  };

  return (
    <Modal
      isOpen
      size="md"
      closeOnBackdrop={!isDeleting}
      onClose={handleClose}
      title={localDraft ? t('del_draft_modal_title') : t('del_modal_title')}
      subtitle={localDraft ? t('del_draft_modal_subtitle') : t('del_modal_subtitle')}
      footer={
        <div className="flex flex-wrap items-center justify-end gap-2.5">
          <Button variant="outline" size="sm" disabled={isDeleting} onClick={handleClose}>
            {t('common_cancel')}
          </Button>
          <Button
            variant="danger"
            size="sm"
            disabled={isDeleting}
            isLoading={isDeleting}
            loadingText={t('del_executing_loading')}
            leftIcon={<AppIcon name="trash" size={15} />}
            onClick={() => {
              void handleConfirm();
            }}
          >
            {t('del_confirm_btn')}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        <DeleteTargetSummaryBox target={target} />

        {!localDraft && (
          <InlineAlert
            variant="warning"
            title={t('del_safety_policy_title')}
            message={t('del_safety_policy_desc')}
          />
        )}

        {modalState.error && (
          <InlineAlert variant="error" title={t('del_err_title')} message={modalState.error} />
        )}

        {!localDraft && (
          <div>
            <label
              htmlFor="admin-delete-reason"
              className="mb-1.5 block text-xs font-bold text-[#1C1F26]"
            >
              {t('del_reason_label')}
            </label>
            <input
              id="admin-delete-reason"
              type="text"
              disabled={isDeleting}
              value={reason}
              onChange={(event) => {
                setReason(event.target.value);
              }}
              placeholder={t('del_reason_placeholder')}
              className="h-10.5 w-full rounded-xl border border-[#C9C5BD] bg-white px-3.5 text-sm font-medium text-[#1C1F26] placeholder-[#9A9FA8] outline-none focus:border-[#0E7C6B]"
            />
          </div>
        )}
      </div>
    </Modal>
  );
};
