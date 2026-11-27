'use client';

/**
 * Khung giao diện quản trị dùng chung (`AdminBillingShell`) cho 11 màn hình `M09` & `M10`:
 * - Tiêu đề trang và cụm nút hành động bên phải.
 * - Banner cảnh báo xung đột phiên bản Optimistic Locking (`409 *_VERSION_CONFLICT`).
 * - Banner thông báo kết quả xóa tương ứng với `deletionMode` (`HARD_DELETED` vs `SOFT_DELETED` / `ARCHIVED`).
 * - Cảnh báo `403` RBAC nếu tài khoản không có quyền Admin và hộp thoại `AdminDeleteConfirmModal`.
 */

import { useTranslations } from 'next-intl';
import { InlineAlert } from '@/components/ui';
import {
  clearAdminDeletionFeedback,
  clearAdminVersionConflictNotice,
} from '@/features/admin-billing/slices/adminBillingSlice';
import type { AdminDeleteConfirmTarget } from '@/features/admin-billing/types/adminCommon.types';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { useAdminBillingLabels } from '../../utils/useAdminBillingLabels';
import { AdminDeleteConfirmModal } from './AdminDeleteConfirmModal';

/**
 * Renders the page header, RBAC/conflict/deletion banners, and `AdminDeleteConfirmModal`.
 *
 * @param props - Page title, subtitle, optional right-hand header actions, local draft delete handler, and body content.
 * @returns Shared Admin Billing page shell.
 */
export const AdminBillingShell = (props: {
  title: string;
  subtitle: string;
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
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[#1C1F26] sm:text-3xl">
            {props.title}
          </h1>
          <p className="mt-1 text-sm font-medium text-[#5B6170]">{props.subtitle}</p>
        </div>

        {props.actions && (
          <div className="flex flex-wrap items-center gap-2.5">{props.actions}</div>
        )}
      </div>

      {forbiddenAccess && (
        <InlineAlert
          variant="error"
          title={t('rbac_forbidden_title')}
          message={t('rbac_forbidden_desc')}
        />
      )}

      {versionConflictNotice && (
        <InlineAlert
          variant="warning"
          title={t('version_conflict_title', { code: versionConflictNotice.errorCode })}
          message={t('version_conflict_desc')}
          onClose={() => {
            dispatch(clearAdminVersionConflictNotice());
          }}
        />
      )}

      {lastDeletionFeedback && (
        <InlineAlert
          variant="success"
          title={t('del_feedback_title', {
            mode: labels.formatDeletionMode(lastDeletionFeedback.deletionMode),
          })}
          message={resolveDeletionMessage()}
          onClose={() => {
            dispatch(clearAdminDeletionFeedback());
          }}
        />
      )}

      {props.children}

      <AdminDeleteConfirmModal onConfirmLocalDraft={props.onConfirmLocalDraft} />
    </div>
  );
};
