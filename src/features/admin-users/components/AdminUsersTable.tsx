'use client';

import { AppIcon } from '@/components/icons';
import { Button, EmptyState } from '@/components/ui';
import type { UserItem } from '../types';
import { formatUserDate, resolveUserDisplayName } from '../utils/userFormatters';
import { AdminUserAvatar } from './AdminUserAvatar';

const getTierBadgeClassName = (tier: string): string => {
  if (tier === 'PRO' || tier === 'PLUS') {
    return 'bg-[#ECEEFB] text-[#3B44B0]';
  }
  return 'bg-[#EFECE6] text-[#5B6170]';
};

/**
 * Renders the Admin Users CRUD table with ID, avatar, name, email, role, status, tier, created date, actions, and pagination.
 *
 * @param props - User items, pagination state, current admin user ID, and CRUD action callbacks.
 * @returns Data table card with pagination controls.
 */
export const AdminUsersTable = (props: {
  users: UserItem[];
  currentUserId: number | string | null;
  page: number;
  limit: number;
  hasNextPage: boolean;
  isLoading: boolean;
  hasActiveFilter: boolean;
  onView: (user: UserItem) => void;
  onEdit: (user: UserItem) => void;
  onDelete: (user: UserItem) => void;
  onPageChange: (nextPage: number) => void;
  onLimitChange: (nextLimit: number) => void;
  onResetFilters: () => void;
}) => {
  if (props.isLoading) {
    return (
      <div className="overflow-hidden rounded-[18px] bg-white p-5 shadow-[0_8px_24px_rgba(28,31,38,0.05)]">
        <div className="flex flex-col gap-3">
          {['row-1', 'row-2', 'row-3', 'row-4', 'row-5'].map((rowKey) => (
            <div
              key={rowKey}
              className="flex items-center justify-between gap-4 border-b border-[#EFECE6] py-3 last:border-b-0"
            >
              <div className="h-4 w-10 animate-pulse rounded bg-[#EFECE6]" />
              <div className="flex items-center gap-2.5">
                <div className="h-9 w-9 animate-pulse rounded-full bg-[#EFECE6]" />
                <div className="flex flex-col gap-1.5">
                  <div className="h-3.5 w-28 animate-pulse rounded bg-[#EFECE6]" />
                  <div className="h-3 w-40 animate-pulse rounded bg-[#F7F5F0]" />
                </div>
              </div>
              <div className="h-6 w-16 animate-pulse rounded-full bg-[#EFECE6]" />
              <div className="h-6 w-16 animate-pulse rounded-full bg-[#EFECE6]" />
              <div className="h-6 w-14 animate-pulse rounded-full bg-[#EFECE6]" />
              <div className="h-4 w-20 animate-pulse rounded bg-[#EFECE6]" />
              <div className="h-8 w-36 animate-pulse rounded-full bg-[#EFECE6]" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-[18px] bg-white shadow-[0_8px_24px_rgba(28,31,38,0.05)]">
      {props.users.length === 0 ? (
        <div className="p-6">
          <EmptyState
            mascotVariant="empty"
            mascotSize={90}
            title="Không tìm thấy người dùng"
            description="Không có tài khoản nào khớp với bộ lọc hiện tại."
            actionLabel={props.hasActiveFilter ? 'Đặt lại bộ lọc' : undefined}
            onActionClick={props.hasActiveFilter ? props.onResetFilters : undefined}
          />
        </div>
      ) : (
        <div className="w-full overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-[#E2DED6] bg-[#F7F5F0]">
                <th
                  scope="col"
                  className="px-3.5 py-3 text-xs font-bold tracking-[0.04em] whitespace-nowrap text-[#5B6170] uppercase"
                >
                  ID
                </th>
                <th
                  scope="col"
                  className="min-w-[240px] px-3.5 py-3 text-xs font-bold tracking-[0.04em] whitespace-nowrap text-[#5B6170] uppercase"
                >
                  NGƯỜI DÙNG
                </th>
                <th
                  scope="col"
                  className="px-3.5 py-3 text-xs font-bold tracking-[0.04em] whitespace-nowrap text-[#5B6170] uppercase"
                >
                  VAI TRÒ
                </th>
                <th
                  scope="col"
                  className="px-3.5 py-3 text-xs font-bold tracking-[0.04em] whitespace-nowrap text-[#5B6170] uppercase"
                >
                  TRẠNG THÁI
                </th>
                <th
                  scope="col"
                  className="px-3.5 py-3 text-xs font-bold tracking-[0.04em] whitespace-nowrap text-[#5B6170] uppercase"
                >
                  GÓI
                </th>
                <th
                  scope="col"
                  className="px-3.5 py-3 text-xs font-bold tracking-[0.04em] whitespace-nowrap text-[#5B6170] uppercase"
                >
                  NGÀY TẠO
                </th>
                <th
                  scope="col"
                  className="px-3.5 py-3 text-right text-xs font-bold tracking-[0.04em] whitespace-nowrap text-[#5B6170] uppercase"
                >
                  THAO TÁC
                </th>
              </tr>
            </thead>

            <tbody>
              {props.users.map((user) => {
                const isAdminRole = user.role?.id === 1;
                const isActiveStatus = user.status?.id === 1;
                const isSelf =
                  props.currentUserId !== null && String(props.currentUserId) === String(user.id);

                return (
                  <tr
                    key={user.id}
                    className="border-b border-[#EFECE6] transition-colors last:border-b-0 hover:bg-[#FCF9F2]/60"
                  >
                    <td className="px-3.5 py-3 align-middle text-sm font-semibold whitespace-nowrap text-[#5B6170]">
                      #{user.id}
                    </td>

                    <td className="px-3.5 py-3 align-middle text-sm">
                      <div className="flex items-center gap-2.5">
                        <AdminUserAvatar user={user} sizePx={36} />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <span className="truncate font-semibold text-[#1C1F26]">
                              {resolveUserDisplayName(user)}
                            </span>
                            {isSelf && (
                              <span className="rounded-full bg-[#FBF0D9] px-2 py-0.5 text-[10px] font-bold text-[#7A5300]">
                                Bạn
                              </span>
                            )}
                          </div>
                          <div className="truncate text-xs text-[#5B6170]">
                            {user.email ?? 'Chưa có email'}
                          </div>
                        </div>
                      </div>
                    </td>

                    <td className="px-3.5 py-3 align-middle text-sm">
                      <span
                        className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${
                          isAdminRole
                            ? 'bg-[#ECEEFB] text-[#3B44B0]'
                            : 'bg-[#EFECE6] text-[#5B6170]'
                        }`}
                      >
                        {isAdminRole ? 'Admin' : 'User'}
                      </span>
                    </td>

                    <td className="px-3.5 py-3 align-middle text-sm">
                      <span
                        className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${
                          isActiveStatus
                            ? 'bg-[#E2F1EE] text-[#0A5F52]'
                            : 'bg-[#FCE8E2] text-[#B5432C]'
                        }`}
                      >
                        {isActiveStatus ? 'Active' : 'Inactive'}
                      </span>
                    </td>

                    <td className="px-3.5 py-3 align-middle text-sm">
                      <span
                        className={`inline-block rounded-full px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${getTierBadgeClassName(
                          user.subscriptionTier,
                        )}`}
                      >
                        {user.subscriptionTier}
                      </span>
                    </td>

                    <td className="px-3.5 py-3 align-middle text-sm whitespace-nowrap text-[#5B6170]">
                      {formatUserDate(user.createdAt)}
                    </td>

                    <td
                      aria-label="Thao tác"
                      className="px-3.5 py-3 text-right align-middle text-sm"
                    >
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            props.onView(user);
                          }}
                          className="inline-flex h-8 cursor-pointer items-center justify-center rounded-full border border-[#DAD6CE] bg-white px-3 text-xs font-semibold whitespace-nowrap text-[#1C1F26] transition-colors hover:bg-[#FCF9F2]"
                        >
                          Xem
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            props.onEdit(user);
                          }}
                          className="inline-flex h-8 cursor-pointer items-center justify-center rounded-full border border-[#0E7C6B] bg-[#E2F1EE] px-3 text-xs font-semibold whitespace-nowrap text-[#0A5F52] transition-colors hover:bg-[#D1EAE5]"
                        >
                          Sửa
                        </button>

                        <button
                          type="button"
                          disabled={isSelf}
                          title={
                            isSelf
                              ? 'Không thể tự xoá tài khoản đang đăng nhập'
                              : `Xoá mềm tài khoản #${user.id}`
                          }
                          onClick={() => {
                            props.onDelete(user);
                          }}
                          className="inline-flex h-8 cursor-pointer items-center justify-center rounded-full border border-[#FCE8E2] bg-[#FCE8E2] px-3 text-xs font-semibold whitespace-nowrap text-[#B5432C] transition-colors hover:bg-[#FAD6CB] disabled:cursor-not-allowed disabled:opacity-45"
                        >
                          Xoá
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EFECE6] bg-[#FAF9F5] px-4 py-3 sm:px-5">
        <div className="flex items-center gap-3 text-xs font-semibold text-[#5B6170]">
          <span>{`Trang ${props.page} · ${props.users.length} người dùng`}</span>
          <label className="inline-flex items-center gap-1.5">
            <span>Hiển thị:</span>
            <select
              aria-label="Số dòng mỗi trang"
              value={props.limit}
              onChange={(e) => {
                props.onLimitChange(Number(e.target.value));
              }}
              className="h-8 cursor-pointer rounded-full border border-[#DAD6CE] bg-white px-2.5 text-xs font-semibold text-[#1C1F26] outline-none focus:border-[#0E7C6B]"
            >
              <option value={10}>10 / trang</option>
              <option value={20}>20 / trang</option>
              <option value={50}>50 / trang</option>
            </select>
          </label>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="secondary"
            size="sm"
            disabled={props.page <= 1 || props.isLoading}
            leftIcon={<AppIcon name="chevron-left" size={14} />}
            onClick={() => {
              props.onPageChange(Math.max(1, props.page - 1));
            }}
          >
            Trang trước
          </Button>
          <Button
            variant="secondary"
            size="sm"
            disabled={!props.hasNextPage || props.isLoading}
            rightIcon={<AppIcon name="chevron-right" size={14} />}
            onClick={() => {
              props.onPageChange(props.page + 1);
            }}
          >
            Trang sau
          </Button>
        </div>
      </div>
    </div>
  );
};
