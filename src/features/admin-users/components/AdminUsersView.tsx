'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { AppIcon, CloseIcon, PlusIcon, RefreshIcon, SearchIcon } from '@/components/icons';
import { Button, InlineAlert, Toast } from '@/components/ui';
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

const ROLE_FILTER_TABS: { key: UserRoleFilterValue; label: string }[] = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 1, label: 'Admin (1)' },
  { key: 2, label: 'User (2)' },
];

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
 * Renders the SVC-1 Admin User CRUD view integrated with `/api/v1/users`.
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

  const [toastState, setToastState] = useState<{
    isOpen: boolean;
    variant: 'success' | 'error';
    title: string;
    message: string;
  }>({
    isOpen: false,
    variant: 'success',
    title: '',
    message: '',
  });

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
    const isUnauthorized = listError?.status === 401;
    return (
      <div className="flex min-h-[420px] w-full items-center justify-center">
        <div className="w-full max-w-md rounded-3xl border border-[#DAD6CE] bg-white p-6 text-center shadow-sm sm:p-8">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#FCE8E2] text-[#B5432C]">
            <AppIcon name="lock" size={26} />
          </div>
          <span className="mt-4 inline-block rounded-full bg-[#FCE8E2] px-3 py-1 text-xs font-extrabold text-[#B5432C]">
            {isUnauthorized ? '401 · CHƯA XÁC THỰC' : '403 · KHÔNG CÓ QUYỀN TRUY CẬP'}
          </span>
          <h1 className="mt-2 text-xl font-bold text-[#1C1F26]">
            {isUnauthorized
              ? 'Phiên đăng nhập không hợp lệ'
              : 'Yêu cầu tài khoản Quản trị viên (role.id = 1)'}
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-[#5B6170]">
            {listError?.message ??
              'Tài khoản hiện tại không có quyền quản lý người dùng. Chỉ tài khoản Admin có role.id === 1 mới được phép truy cập.'}
          </p>
          <div className="mt-5 flex justify-center gap-2.5">
            <Link
              href={isUnauthorized ? '/dang-nhap?redirect=/admin/users' : '/admin'}
              className="inline-flex h-10 items-center justify-center rounded-full bg-[#0E7C6B] px-5 text-xs font-bold text-white transition-colors hover:bg-[#0A5F52]"
            >
              {isUnauthorized ? 'Đăng nhập lại' : 'Về Bảng điều khiển'}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const normalizedQuery = normalizeSearchText(searchQuery);
  const visibleUsers = users.filter((item) => {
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
      setToastState({
        isOpen: true,
        variant: 'error',
        title: 'Thao tác bị từ chối',
        message: 'Không thể tự xoá tài khoản quản trị đang đăng nhập.',
      });
      return;
    }

    setIsDeleting(true);
    try {
      await adminUsersApi.deleteUser(target.id);
      setDeletingUser(null);
      setToastState({
        isOpen: true,
        variant: 'success',
        title: 'Đã xoá người dùng',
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
      setToastState({
        isOpen: true,
        variant: 'error',
        title: 'Xoá không thành công',
        message: parsed.message,
      });
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="flex w-full min-w-0 flex-col gap-5">
      {/* Page Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="text-xs font-bold tracking-[0.12em] text-[#0E7C6B] uppercase">
            SVC-1 · ADM03
          </div>
          <h1 className="mt-0.5 text-[30px] leading-9 font-bold tracking-[-0.02em] text-[#1C1F26]">
            Người dùng
          </h1>
          <div className="mt-0.5 text-sm text-[#5B6170]">
            Danh sách, tìm kiếm, tạo mới, cập nhật và xoá mềm tài khoản qua API Gateway
          </div>
        </div>

        <div className="flex items-center gap-2.5">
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
        </div>
      </div>

      {/* 4 KPI Cards (live page metrics) */}
      <AdminUsersKpiGrid page={page} users={users} isLoading={isLoading} />

      {/* Notice Banner */}
      <div className="flex items-center gap-2.5 rounded-[14px] bg-[#FBF0D9] px-4 py-3 text-[13px] text-[#1C1F26]">
        <AppIcon name="info" size={16} className="shrink-0 text-[#7A5300]" />
        <span>
          Chuyển trạng thái sang Inactive (2) hoặc xoá mềm tài khoản → người dùng không đăng nhập
          được. Dữ liệu đồng bộ trực tiếp từ API `/api/v1/users`.
        </span>
      </div>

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

      {/* Search, Role Filters & Sort Row */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <label className="w-full sm:w-[300px]">
            <span className="sr-only">Tìm theo ID, tên, email trên trang</span>
            <span className="flex h-[42px] items-center gap-2 rounded-xl border-[1.5px] border-[#C9C5BD] bg-white px-3.5 transition-colors focus-within:border-[#0E7C6B]">
              <SearchIcon size={16} className="shrink-0 text-[#5B6170]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                }}
                placeholder="Lọc nhanh tên, email, ID..."
                className="min-w-0 flex-1 border-none bg-transparent text-sm text-[#1C1F26] outline-none placeholder:text-[#A9AEB8]"
              />
              {searchQuery.length > 0 && (
                <button
                  type="button"
                  aria-label="Xoá từ khoá tìm kiếm"
                  onClick={() => {
                    setSearchQuery('');
                  }}
                  className="inline-flex h-6 w-6 shrink-0 cursor-pointer items-center justify-center rounded-full text-[#5B6170] hover:bg-[#F7F5F0] hover:text-[#1C1F26]"
                >
                  <CloseIcon size={14} />
                </button>
              )}
            </span>
          </label>

          {ROLE_FILTER_TABS.map((tab) => {
            const isActive = roleFilter === tab.key;
            return (
              <button
                key={String(tab.key)}
                type="button"
                aria-pressed={isActive}
                onClick={() => {
                  setRoleFilter(tab.key);
                  setPage(1);
                }}
                className={`h-9 cursor-pointer rounded-full px-3.5 text-[13px] font-semibold whitespace-nowrap transition-colors ${
                  isActive
                    ? 'border-[1.5px] border-[#0E7C6B] bg-[#E2F1EE] text-[#0A5F52]'
                    : 'border border-[#DAD6CE] bg-white text-[#1C1F26] hover:bg-[#FCF9F2]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <label className="inline-flex items-center gap-2 text-xs font-semibold text-[#5B6170]">
          <span>Sắp xếp:</span>
          <select
            aria-label="Sắp xếp theo ngày tạo"
            value={sortOrder}
            onChange={(e) => {
              setSortOrder(e.target.value === 'ASC' ? 'ASC' : 'DESC');
              setPage(1);
            }}
            className="h-9 cursor-pointer rounded-full border border-[#DAD6CE] bg-white px-3 text-xs font-semibold text-[#1C1F26] outline-none focus:border-[#0E7C6B]"
          >
            <option value="DESC">Mới nhất trước</option>
            <option value="ASC">Cũ nhất trước</option>
          </select>
        </label>
      </div>

      {/* Users CRUD Table */}
      <AdminUsersTable
        users={visibleUsers}
        currentUserId={currentUser?.id ?? null}
        page={page}
        limit={limit}
        hasNextPage={hasNextPage}
        isLoading={isLoading}
        hasActiveFilter={searchQuery.trim().length > 0 || roleFilter !== 'ALL'}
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
          setToastState({
            isOpen: true,
            variant: 'success',
            title: mode === 'create' ? 'Tạo người dùng thành công' : 'Cập nhật thành công',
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

      {/* Toast Notifications */}
      <Toast
        isOpen={toastState.isOpen}
        variant={toastState.variant}
        title={toastState.title}
        message={toastState.message}
        onClose={() => {
          setToastState((prev) => ({ ...prev, isOpen: false }));
        }}
      />
    </div>
  );
};
