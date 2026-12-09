'use client';

import type { AdminTableColumn } from '@/components/admin';
import { AdminDataCard, AdminPagination, AdminTable } from '@/components/admin';
import { AppIcon } from '@/components/icons';
import { Badge } from '@/components/ui';
import type { UserItem, UserListPagination } from '../types';
import { formatUserDate, resolveUserDisplayName } from '../utils/userFormatters';
import { AdminUserAvatar } from './AdminUserAvatar';

const ROW_ACTION_CLASS =
  'inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-full border border-gm-outline bg-white px-3 text-xs font-semibold whitespace-nowrap text-gm-ink transition-colors disabled:cursor-not-allowed disabled:opacity-45';

/**
 * Bảng người dùng của Admin: thông tin, vai trò, trạng thái, gói, ngày tạo, thao tác và phân trang.
 *
 * @param props - Danh sách người dùng, trạng thái phân trang, mã admin hiện tại và các hàm thao tác.
 * @returns Thẻ dữ liệu chứa bảng và phân trang.
 */
export const AdminUsersTable = (props: {
  users: UserItem[];
  currentUserId: number | string | null;
  page: number;
  limit: number;
  hasNextPage: boolean;
  pagination: UserListPagination | null;
  isLoading: boolean;
  hasActiveFilter: boolean;
  onView: (user: UserItem) => void;
  onEdit: (user: UserItem) => void;
  onDelete: (user: UserItem) => void;
  onPageChange: (nextPage: number) => void;
  onLimitChange: (nextLimit: number) => void;
  onResetFilters: () => void;
}) => {
  const isSelf = (user: UserItem) =>
    props.currentUserId !== null && String(props.currentUserId) === String(user.id);

  const columns: AdminTableColumn<UserItem>[] = [
    {
      key: 'index',
      header: 'STT',
      render: (user) => (
        <span className="font-semibold text-gm-ink-muted">
          {(props.page - 1) * props.limit + props.users.indexOf(user) + 1}
        </span>
      ),
    },
    {
      key: 'user',
      header: 'Người dùng',
      className: 'min-w-[240px]',
      render: (user) => (
        <div className="flex items-center gap-2.5">
          <AdminUserAvatar user={user} sizePx={36} />
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="truncate font-semibold text-gm-ink">
                {resolveUserDisplayName(user)}
              </span>
              {isSelf(user) && <Badge variant="neutral">Bạn</Badge>}
            </div>
            <div className="truncate text-xs text-gm-ink-muted">
              {user.email ?? 'Chưa có email'}
            </div>
          </div>
        </div>
      ),
    },
    {
      key: 'role',
      header: 'Vai trò',
      render: (user) => (
        <span className="text-gm-ink">{user.role?.id === 1 ? 'Admin' : 'User'}</span>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (user) =>
        user.status?.id === 1 ? (
          <Badge variant="success">Hoạt động</Badge>
        ) : (
          <Badge variant="neutral">Đã khoá</Badge>
        ),
    },
    {
      key: 'tier',
      header: 'Gói',
      render: (user) => (
        <span
          className={`text-xs font-bold ${user.subscriptionTier === 'FREE' ? 'text-gm-ink-muted' : 'text-gm-ink'}`}
        >
          {user.subscriptionTier}
        </span>
      ),
    },
    {
      key: 'createdAt',
      header: 'Ngày tạo',
      render: (user) => (
        <span className="whitespace-nowrap text-gm-ink-muted">
          {formatUserDate(user.createdAt)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Thao tác',
      align: 'right',
      render: (user) => (
        <div className="inline-flex items-center justify-end gap-1.5">
          <button
            type="button"
            onClick={() => {
              props.onView(user);
            }}
            className={`${ROW_ACTION_CLASS} hover:border-[#C9C5BD] hover:bg-gm-canvas`}
          >
            <AppIcon name="eye" size={14} className="text-gm-ink-secondary" />
            Xem
          </button>
          <button
            type="button"
            onClick={() => {
              props.onEdit(user);
            }}
            className={`${ROW_ACTION_CLASS} hover:border-gm-primary/40 hover:bg-gm-primary-soft/60`}
          >
            <AppIcon name="edit" size={14} className="text-gm-primary" />
            Sửa
          </button>
          <button
            type="button"
            disabled={isSelf(user)}
            title={
              isSelf(user)
                ? 'Không thể tự xoá tài khoản đang đăng nhập'
                : `Xoá tài khoản #${user.id}`
            }
            onClick={() => {
              props.onDelete(user);
            }}
            className={`${ROW_ACTION_CLASS} hover:border-gm-error/30 hover:bg-[#FEF2F2] disabled:hover:border-gm-outline disabled:hover:bg-white`}
          >
            <AppIcon name="trash" size={14} className="text-gm-error" />
            Xoá
          </button>
        </div>
      ),
    },
  ];

  return (
    <AdminDataCard
      footer={
        <AdminPagination
          page={props.page}
          hasNext={props.hasNextPage}
          total={props.pagination?.totalItems}
          totalPages={props.pagination?.totalPages}
          itemCount={props.users.length}
          itemLabel="người dùng"
          isLoading={props.isLoading}
          pageSize={props.limit}
          onPageChange={props.onPageChange}
          onPageSizeChange={props.onLimitChange}
        />
      }
    >
      <AdminTable
        columns={columns}
        rows={props.users}
        getRowKey={(user) => user.id}
        isLoading={props.isLoading}
        emptyTitle="Không tìm thấy người dùng"
        emptyDescription="Không có tài khoản nào khớp với bộ lọc hiện tại."
        emptyActionLabel={props.hasActiveFilter ? 'Đặt lại bộ lọc' : undefined}
        onEmptyAction={props.hasActiveFilter ? props.onResetFilters : undefined}
      />
    </AdminDataCard>
  );
};
