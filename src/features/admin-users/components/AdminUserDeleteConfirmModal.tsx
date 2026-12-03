'use client';

import { Button, Modal } from '@/components/ui';
import type { UserItem } from '../types';
import { resolveUserDisplayName } from '../utils/userFormatters';

/**
 * Confirmation modal before soft-deleting a user (`DELETE /api/v1/users/:id`).
 *
 * @param props - Target user, submitting state, cancel callback, and confirm callback.
 * @returns Confirmation dialog element when a target user is selected.
 */
export const AdminUserDeleteConfirmModal = (props: {
  targetUser: UserItem | null;
  isSubmitting: boolean;
  onCancel: () => void;
  onConfirm: (user: UserItem) => void;
}) => {
  const user = props.targetUser;

  return (
    <Modal
      isOpen={user !== null}
      onClose={props.onCancel}
      size="sm"
      title="Xác nhận xoá người dùng"
      subtitle={
        user ? `${resolveUserDisplayName(user)} (${user.email ?? `#${user.id}`})` : undefined
      }
      footer={
        <div className="flex items-center justify-end gap-2.5">
          <Button
            variant="secondary"
            size="sm"
            onClick={props.onCancel}
            disabled={props.isSubmitting}
          >
            Huỷ
          </Button>
          <Button
            variant="danger"
            size="sm"
            isLoading={props.isSubmitting}
            onClick={() => {
              if (user) {
                props.onConfirm(user);
              }
            }}
          >
            Xoá người dùng
          </Button>
        </div>
      }
    >
      <p className="text-sm leading-relaxed text-[#5B6170]">
        Tài khoản <strong className="text-[#1C1F26]">#{user?.id}</strong> sẽ bị xoá mềm khỏi danh
        sách hoạt động (`DELETE /api/v1/users/{user?.id}`). Bạn có chắc chắn muốn tiếp tục?
      </p>
    </Modal>
  );
};
