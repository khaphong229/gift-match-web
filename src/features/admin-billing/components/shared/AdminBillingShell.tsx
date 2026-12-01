'use client';

/**
 * Khung giao diện quản trị dùng chung (`AdminBillingShell`) cho 11 màn hình `M09` & `M10`:
 * - Tiêu đề trang và cụm nút hành động bên phải.
 * - Toast cảnh báo xung đột phiên bản Optimistic Locking (`409 *_VERSION_CONFLICT`).
 * - Toast thông báo kết quả xóa tương ứng với `deletionMode` (`HARD_DELETED` vs `SOFT_DELETED` / `ARCHIVED`).
 * - Toast cảnh báo `403` RBAC nếu tài khoản không có quyền Admin và hộp thoại `AdminDeleteConfirmModal`.
 */

import { useTranslations } from 'next-intl';
import { Toast } from '@/components/ui';
import {
  clearAdminDeletionFeedback,
  clearAdminForbiddenAccess,
  clearAdminVersionConflictNotice,
} from '@/features/admin-billing/slices/adminBillingSlice';
import type { AdminDeleteConfirmTarget } from '@/features/admin-billing/types/adminCommon.types';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { useAdminBillingLabels } from '../../utils/useAdminBillingLabels';
import { AdminDeleteConfirmModal } from './AdminDeleteConfirmModal';

/**
 * Renders the page header, RBAC/conflict/deletion toast notifications, and `AdminDeleteConfirmModal`.
 *
 * @param props - Page title, optional right-hand header actions, local draft delete handler, and body content.
 * @returns Shared Admin Billing page shell.
 */
export const AdminBillingShell = (props: {
  title: string;
  actions?: React.ReactNode;
  onConfirmLocalDraft?: (target: AdminDeleteConfirmTarget) => void;
  children: React.ReactNode;
}) => {
  const t = useTranslations('AdminBilling');
  const labels = useAdminBillingLabels();
  const dispatch = useAppDispatch();

  const forbiddenAccess = useAppSelector((state) => state.adminBilling.forbiddenAccess);
  const lastDeletionFeedback = useAppSelector((state) => state.adminBilling.lastDeletionFeedback);
  const versionConflictNotice = useAppSelector((state) => state.adminBilling.versionConflictNotice);

  const resolveDeletionMessage = (): string => {
    if (!lastDeletionFeedback) {
      return '';
    }
    if (lastDeletionFeedback.deletionMode === 'HARD_DELETED') {
      return t('del_feedback_hard', { label: lastDeletionFeedback.entityLabel });
    }
    if (lastDeletionFeedback.deletionMode === 'ARCHIVED') {
      return t('del_feedback_archived', { label: lastDeletionFeedback.entityLabel });
    }
    return t('del_feedback_soft', { label: lastDeletionFeedback.entityLabel });
  };

  return (
    <div className="flex w-full min-w-0 flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-extrabold tracking-tight text-[#23272D] sm:text-3xl">
          {props.title}
        </h1>

        {props.actions && (
          <div className="flex flex-wrap items-center gap-2.5">{props.actions}</div>
        )}
      </div>

      <Toast
        isOpen={forbiddenAccess}
        variant="error"
        title={t('rbac_forbidden_title')}
        message={t('rbac_forbidden_desc')}
        autoHideMs={null}
        onClose={() => {
          dispatch(clearAdminForbiddenAccess());
        }}
      />

      <Toast
        isOpen={versionConflictNotice !== null}
        variant="warning"
        title={
          versionConflictNotice
            ? t('version_conflict_title', { code: versionConflictNotice.errorCode })
            : undefined
        }
        message={t('version_conflict_desc')}
        onClose={() => {
          dispatch(clearAdminVersionConflictNotice());
        }}
      />

      <Toast
        isOpen={lastDeletionFeedback !== null}
        variant="success"
        title={
          lastDeletionFeedback
            ? t('del_feedback_title', {
                mode: labels.formatDeletionMode(lastDeletionFeedback.deletionMode),
              })
            : undefined
        }
        message={resolveDeletionMessage()}
        onClose={() => {
          dispatch(clearAdminDeletionFeedback());
        }}
      />

      {props.children}

      <AdminDeleteConfirmModal onConfirmLocalDraft={props.onConfirmLocalDraft} />
    </div>
  );
};
