'use client';

import { AdminConfirmDialog } from '@/components/admin/AdminConfirmDialog';

/**
 * Hộp thoại xác nhận trước khi đăng xuất, gồm nút "Huỷ" và "Đăng xuất".
 *
 * @param props - Trạng thái mở, mô tả tuỳ chọn và các hàm xử lý xác nhận/huỷ.
 * @returns Hộp thoại xác nhận đăng xuất.
 */
export const LogoutConfirmDialog = (props: {
  isOpen: boolean;
  description?: string;
  onConfirm: () => void;
  onCancel: () => void;
}) => (
  <AdminConfirmDialog
    isOpen={props.isOpen}
    title="Đăng xuất"
    description={props.description ?? 'Bạn có chắc muốn đăng xuất khỏi tài khoản?'}
    confirmLabel="Đăng xuất"
    icon="logout"
    onConfirm={props.onConfirm}
    onCancel={props.onCancel}
  />
);
