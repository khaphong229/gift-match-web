'use client';

import { useEffect, useState } from 'react';
import {
  AdminAccessDenied,
  AdminPageHeader,
  AdminSearchInput,
  AdminToolbar,
} from '@/components/admin';
import { PlusIcon, RefreshIcon } from '@/components/icons';
import { Button, InlineAlert, Select, toast } from '@/components/ui';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { normalizeSearchText } from '@/utils/normalizeSearchText';
import { adminUsersApi, parseAdminUserApiError } from '../services/adminUsersApi';
import type { UserItem, UserRoleFilterValue, UserSortOrder } from '../types';
import { resolveUserDisplayName } from '../utils/userFormatters';
import { AdminUserDeleteConfirmModal } from './AdminUserDeleteConfirmModal';
import { AdminUserDetailModal } from './AdminUserDetailModal';
import { AdminUserFormModal } from './AdminUserFormModal';
import { AdminUsersKpiGrid } from './AdminUsersKpiGrid';
import { AdminUsersTable } from './AdminUsersTable';

const ROLE_FILTER_OPTIONS = [
  { value: 'ALL', label: 'Tất cả' },
  { value: '1', label: 'Admin' },
  { value: '2', label: 'User' },
];

const TIER_FILTER_OPTIONS = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'FREE', label: 'FREE' },
  { value: 'PLUS', label: 'PLUS' },
  { value: 'PRO', label: 'PRO' },
];

const SORT_OPTIONS = [
  { value: 'DESC', label: 'Mới nhất trước' },
  { value: 'ASC', label: 'Cũ nhất trước' },
];

const parseRoleFilter = (value: string): UserRoleFilterValue => {
  if (value === '1') {
    return 1;
  }
  if (value === '2') {
    return 2;
  }
  return 'ALL';
};

/**
 * Checks strictly whether the currently authenticated user has `role.id === 1`.
 * When `user` is not yet hydrated into Redux, route-level `AdminGuard` governs auth loading.
 *
 * @param user - Currently authenticated user from Redux store.
 * @returns `true` if the user can access Admin User CRUD, `false` otherwise.
 */
const hasStrictAdminRoleId = (user: ReturnType<typeof useAuth>['user']): boolean => {
  if (!user) {
    return true;
  }
  if (typeof user.role === 'object' && user.role !== null) {
    return user.role.id === 1;
  }
  return false;
};

/**
 * Renders the Admin User CRUD view integrated with `/api/v1/users`.
 *
 * @returns Full user CRUD management screen with RBAC check, filters, pagination, and modals.
 */
export const AdminUsersView = () => {
  const { user: currentUser } = useAuth();
  const isStrictAdmin = hasStrictAdminRoleId(currentUser);

  const [users, setUsers] = useState<UserItem[]>([]);
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [roleFilter, setRoleFilter] = useState<UserRoleFilterValue>('ALL');
  const [tierFilter, setTierFilter] = useState('ALL');
  const [sortOrder, setSortOrder] = useState<UserSortOrder>('DESC');
  const [searchQuery, setSearchQuery] = useState('');
  const [reloadVersion, setReloadVersion] = useState(0);

  const [isLoading, setIsLoading] = useState(isStrictAdmin);
  const [listError, setListError] = useState<{ status: number; message: string } | null>(null);

  const [detailUser, setDetailUser] = useState<UserItem | null>(null);
  const [formState, setFormState] = useState<{
    isOpen: boolean;
    mode: 'create' | 'edit';
    editingUser: UserItem | null;
  }>({
    isOpen: false,
    mode: 'create',
    editingUser: null,
  });
  const [deletingUser, setDeletingUser] = useState<UserItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    let isCancelled = false;

    const fetchPage = async () => {
      setIsLoading(true);
      setListError(null);
      try {
        const result = await adminUsersApi.getUsers({
          page,
          limit,
          roleId: roleFilter === 'ALL' ? undefined : roleFilter,
          sortOrder,
        });
        if (!isCancelled) {
          setUsers(result.data);
          setHasNextPage(result.hasNextPage);
        }
      } catch (error) {
        if (!isCancelled) {
          const parsed = parseAdminUserApiError(error, 'Không thể tải danh sách người dùng.');
          setListError({ status: parsed.status, message: parsed.message });
          setUsers([]);
          setHasNextPage(false);
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    };

    if (isStrictAdmin) {
      void fetchPage();
    }

    return () => {
      isCancelled = true;
    };
  }, [isStrictAdmin, page, limit, roleFilter, sortOrder, reloadVersion]);

  if (!isStrictAdmin || listError?.status === 401 || listError?.status === 403) {
    return (
      <AdminAccessDenied
        status={listError?.status === 401 ? 401 : 403}
        message={listError?.message}
        redirectPath="/admin/users"
      />
    );
  }

  const normalizedQuery = normalizeSearchText(searchQuery);
  const visibleUsers = users.filter((item) => {
    if (tierFilter !== 'ALL' && item.subscriptionTier !== tierFilter) {
      return false;
    }
    if (normalizedQuery.length === 0) {
      return true;
    }
    const nameMatch = normalizeSearchText(resolveUserDisplayName(item)).includes(normalizedQuery);
    const emailMatch = normalizeSearchText(item.email ?? '').includes(normalizedQuery);
    const idMatch = String(item.id).includes(normalizedQuery);
    return nameMatch || emailMatch || idMatch;
  });

  const handleConfirmDelete = async (target: UserItem) => {
    if (currentUser && String(currentUser.id) === String(target.id)) {
      setDeletingUser(null);
      toast.error('Thao tác bị từ chối', {
        message: 'Không thể tự xoá tài khoản quản trị đang đăng nhập.',
      });
      return;
    }

    setIsDeleting(true);
    try {
      await adminUsersApi.deleteUser(target.id);
      setDeletingUser(null);
      toast.success('Đã xoá người dùng', {
        message: `Tài khoản #${target.id} (${resolveUserDisplayName(target)}) đã được xoá mềm.`,
      });

      if (users.length === 1 && page > 1) {
        setPage((prev) => Math.max(1, prev - 1));
      } else {
        setReloadVersion((v) => v + 1);
      }
    } catch (error) {
      const parsed = parseAdminUserApiError(error, 'Không thể xoá người dùng.');
      setDeletingUser(null);
      toast.error('Xoá không thành công', { message: parsed.message });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="flex w-full min-w-0 flex-col gap-5">
      <AdminPageHeader
        title="Người dùng"
        description="Danh sách, tìm kiếm, tạo mới, cập nhật và xoá tài khoản người dùng"
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={<RefreshIcon size={15} className={isLoading ? 'animate-spin' : ''} />}
              disabled={isLoading}
              onClick={() => {
                setReloadVersion((v) => v + 1);
              }}
            >
              Làm mới
            </Button>
            <Button
              variant="primary"
              size="sm"
              leftIcon={<PlusIcon size={16} />}
              className="border-[#0E7C6B]! bg-[#0E7C6B]! hover:bg-[#0A5F52]!"
              onClick={() => {
                setFormState({ isOpen: true, mode: 'create', editingUser: null });
              }}
            >
              Tạo người dùng
            </Button>
          </>
        }
      />

      {/* 4 KPI Cards (live page metrics) */}
      <AdminUsersKpiGrid page={page} users={users} isLoading={isLoading} />

      {/* API Error Alert (non-auth errors such as 400/500) */}
      {listError && (
        <InlineAlert
          variant="error"
          title="Không thể tải dữ liệu người dùng"
          message={listError.message}
          actionLabel="Thử lại"
          onActionClick={() => {
            setReloadVersion((v) => v + 1);
          }}
        />
      )}

      <AdminToolbar
        trailing={
          <Select
            label="Sắp xếp"
            value={sortOrder}
            options={SORT_OPTIONS}
            onChange={(value) => {
              setSortOrder(value === 'ASC' ? 'ASC' : 'DESC');
              setPage(1);
            }}
          />
        }
      >
        <AdminSearchInput
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Lọc nhanh tên, email, ID..."
          ariaLabel="Tìm theo ID, tên, email trên trang"
        />
        <Select
          label="Vai trò"
          value={String(roleFilter)}
          options={ROLE_FILTER_OPTIONS}
          onChange={(value) => {
            setRoleFilter(parseRoleFilter(value));
            setPage(1);
          }}
        />
        <Select
          label="Gói"
          value={tierFilter}
          options={TIER_FILTER_OPTIONS}
          onChange={setTierFilter}
        />
      </AdminToolbar>

      {/* Users CRUD Table */}
      <AdminUsersTable
        users={visibleUsers}
        currentUserId={currentUser?.id ?? null}
        page={page}
        limit={limit}
        hasNextPage={hasNextPage}
        isLoading={isLoading}
        hasActiveFilter={
          searchQuery.trim().length > 0 || roleFilter !== 'ALL' || tierFilter !== 'ALL'
        }
        onView={(user) => {
          setDetailUser(user);
        }}
        onEdit={(user) => {
          setFormState({ isOpen: true, mode: 'edit', editingUser: user });
        }}
        onDelete={(user) => {
          setDeletingUser(user);
        }}
        onPageChange={(nextPage) => {
          setPage(nextPage);
        }}
        onLimitChange={(nextLimit) => {
          setLimit(nextLimit);
          setPage(1);
        }}
        onResetFilters={() => {
          setSearchQuery('');
          setRoleFilter('ALL');
          setTierFilter('ALL');
          setPage(1);
        }}
      />

      {/* Detail Modal */}
      <AdminUserDetailModal
        user={detailUser}
        onClose={() => {
          setDetailUser(null);
        }}
        onRequestEdit={(user) => {
          setFormState({ isOpen: true, mode: 'edit', editingUser: user });
        }}
      />

      {/* Create / Edit Modal */}
      <AdminUserFormModal
        isOpen={formState.isOpen}
        mode={formState.mode}
        editingUser={formState.editingUser}
        onClose={() => {
          setFormState({ isOpen: false, mode: 'create', editingUser: null });
        }}
        onSaved={(savedUser, mode) => {
          setFormState({ isOpen: false, mode: 'create', editingUser: null });
          toast.success(mode === 'create' ? 'Tạo người dùng thành công' : 'Cập nhật thành công', {
            message:
              mode === 'create'
                ? `Đã tạo tài khoản #${savedUser.id} (${savedUser.email ?? resolveUserDisplayName(savedUser)}).`
                : `Đã lưu thay đổi cho tài khoản #${savedUser.id}.`,
          });
          setReloadVersion((v) => v + 1);
        }}
      />

      {/* Delete Confirm Modal */}
      <AdminUserDeleteConfirmModal
        targetUser={deletingUser}
        isSubmitting={isDeleting}
        onCancel={() => {
          if (!isDeleting) {
            setDeletingUser(null);
          }
        }}
        onConfirm={(user) => {
          void handleConfirmDelete(user);
        }}
      />
    </div>
  );
};
