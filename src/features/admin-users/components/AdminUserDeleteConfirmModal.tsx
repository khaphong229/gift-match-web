'use client';

import { AdminConfirmDialog } from '@/components/admin';
import type { UserItem } from '../types';
import { resolveUserDisplayName } from '../utils/userFormatters';

/**
 * Hộp thoại xác nhận trước khi xoá mềm người dùng.
 *
 * @param props - Người dùng cần xoá, trạng thái gửi, hàm huỷ và hàm xác nhận.
 * @returns `AdminConfirmDialog` khi có người dùng được chọn.
 */
export const AdminUserDeleteConfirmModal = (props: {
  targetUser: UserItem | null;
  isSubmitting: boolean;
  onCancel: () => void;
  onConfirm: (user: UserItem) => void;
}) => {
  const user = props.targetUser;

  return (
    <AdminConfirmDialog
      isOpen={user !== null}
      title="Xác nhận xoá người dùng"
      confirmLabel="Xoá người dùng"
      isSubmitting={props.isSubmitting}
      onCancel={props.onCancel}
      onConfirm={() => {
        if (user) {
          props.onConfirm(user);
        }
      }}
      description={
        <>
          Tài khoản{' '}
          <strong className="text-gm-ink">{user ? resolveUserDisplayName(user) : ''}</strong> (
          {user?.email ?? `#${user?.id}`}) sẽ bị xoá khỏi danh sách và không thể đăng nhập nữa. Bạn
          có chắc chắn muốn tiếp tục?
        </>
      }
    />
  );
};
