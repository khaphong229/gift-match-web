'use client';

/**
 * Khung giao diện quản trị dùng chung (`AdminBillingShell`) cho 11 màn hình `M09` & `M10`:
 * - Tiêu đề trang chuẩn `AdminPageHeader` và cụm nút hành động bên phải.
 * - Màn chặn quyền `AdminAccessDenied` khi nhận `403` RBAC.
 * - Thông báo nổi `toast` cho xung đột phiên bản Optimistic Locking (`409`) và kết quả xóa.
 * - Hộp thoại xác nhận xóa `AdminDeleteConfirmModal`.
 */

import { useEffect } from 'react';
import { AdminAccessDenied, AdminPageHeader } from '@/components/admin';
import { toast } from '@/components/ui';
import {
  clearAdminDeletionFeedback,
  clearAdminVersionConflictNotice,
} from '@/features/admin-billing/slices/adminBillingSlice';
import type { AdminDeleteConfirmTarget } from '@/features/admin-billing/types/adminCommon.types';
import { useAdminBillingLabels } from '@/features/admin-billing/utils/useAdminBillingLabels';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { AdminDeleteConfirmModal } from './AdminDeleteConfirmModal';

/**
 * Resolves a human-readable Vietnamese deletion feedback message by deletion mode.
 *
 * @param deletionMode - Backend deletion mode (`HARD_DELETED`, `ARCHIVED`, or `SOFT_DELETED`).
 * @param entityLabel - Display name of the deleted entity.
 * @returns Localized deletion summary sentence.
 */
const resolveDeletionMessage = (deletionMode: string, entityLabel: string): string => {
  if (deletionMode === 'HARD_DELETED') {
    return `${entityLabel} chưa phát sinh dữ liệu liên quan và đã được xóa vĩnh viễn.`;
  }
  if (deletionMode === 'ARCHIVED') {
    return `${entityLabel} đã phát sinh dữ liệu lịch sử nên được chuyển sang lưu trữ an toàn.`;
  }
  return `${entityLabel} đã được chuyển vào lưu trữ để bảo toàn dữ liệu đối soát.`;
};

/**
 * Renders the shared Admin Billing page header, 403 guard, imperative toast feedback, and delete dialog.
 *
 * @param props - Page title, optional description, header actions, local draft delete handler, and body content.
 * @returns Standardized Admin Billing page shell.
 */
export const AdminBillingShell = (props: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  onConfirmLocalDraft?: (target: AdminDeleteConfirmTarget) => void;
  children: React.ReactNode;
}) => {
  const labels = useAdminBillingLabels();
  const dispatch = useAppDispatch();

  const forbiddenAccess = useAppSelector((state) => state.adminBilling.forbiddenAccess);
  const lastDeletionFeedback = useAppSelector((state) => state.adminBilling.lastDeletionFeedback);
  const versionConflictNotice = useAppSelector((state) => state.adminBilling.versionConflictNotice);

  useEffect(() => {
    if (!versionConflictNotice) {
      return;
    }
    toast.warning(`Phát hiện xung đột phiên bản (${versionConflictNotice.errorCode})`, {
      message:
        'Quản trị viên khác vừa cập nhật bản ghi này. Hệ thống đã tự động tải lại phiên bản mới nhất.',
    });
    dispatch(clearAdminVersionConflictNotice());
  }, [dispatch, versionConflictNotice]);

  useEffect(() => {
    if (!lastDeletionFeedback) {
      return;
    }
    toast.success(
      `Hoàn tất thao tác xóa (${labels.formatDeletionMode(lastDeletionFeedback.deletionMode)})`,
      {
        message: resolveDeletionMessage(
          lastDeletionFeedback.deletionMode,
          lastDeletionFeedback.entityLabel,
        ),
      },
    );
    dispatch(clearAdminDeletionFeedback());
  }, [dispatch, labels, lastDeletionFeedback]);

  if (forbiddenAccess) {
    return (
      <AdminAccessDenied
        status={403}
        message="Tài khoản hiện tại không có quyền quản trị phân hệ Thanh toán & Xu thưởng."
      />
    );
  }

  return (
    <div className="flex w-full min-w-0 flex-col gap-5">
      <AdminPageHeader
        title={props.title}
        description={props.description}
        actions={props.actions}
      />

      {props.children}

      <AdminDeleteConfirmModal onConfirmLocalDraft={props.onConfirmLocalDraft} />
    </div>
  );
};
