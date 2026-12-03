'use client';

import { useEffect, useState } from 'react';
import { Button, InlineAlert, Modal } from '@/components/ui';
import { adminUsersApi, parseAdminUserApiError } from '../services/adminUsersApi';
import type { UserItem } from '../types';
import { formatUserDate, formatUserGender, resolveUserDisplayName } from '../utils/userFormatters';
import { AdminUserAvatar } from './AdminUserAvatar';

const UserDetailFieldsGrid = (props: { user: UserItem }) => {
  const fields = [
    { label: 'Họ (Last name)', value: props.user.lastName ?? '—' },
    { label: 'Tên (First name)', value: props.user.firstName ?? '—' },
    { label: 'Số điện thoại', value: props.user.phone ?? '—' },
    { label: 'Ngày sinh', value: formatUserDate(props.user.birthDate) },
    { label: 'Giới tính', value: formatUserGender(props.user.gender) },
    {
      label: 'Nhà cung cấp / Onboard',
      value: `${props.user.provider} · ${props.user.isOnboarded ? 'Đã onboard' : 'Chưa onboard'}`,
    },
    { label: 'Hạn mức người nhận', value: String(props.user.maxRecipientsQuota) },
    { label: 'Mã giới thiệu', value: props.user.referredByCode ?? '—' },
    { label: 'Ngày tạo', value: formatUserDate(props.user.createdAt) },
    { label: 'Cập nhật lần cuối', value: formatUserDate(props.user.updatedAt) },
  ];

  return (
    <dl className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
      {fields.map((field) => (
        <div key={field.label} className="rounded-xl border border-[#EFECE6] px-3.5 py-2.5">
          <dt className="text-xs font-medium text-[#5B6170]">{field.label}</dt>
          <dd className="mt-0.5 font-semibold text-[#1C1F26]">{field.value}</dd>
        </div>
      ))}
    </dl>
  );
};

const DetailModalBody = (props: {
  initialUser: UserItem;
  onClose: () => void;
  onRequestEdit: (user: UserItem) => void;
}) => {
  const [detailUser, setDetailUser] = useState<UserItem>(props.initialUser);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    let isCancelled = false;

    const loadDetail = async () => {
      try {
        const fetched = await adminUsersApi.getUserById(props.initialUser.id);
        if (!isCancelled) {
          setDetailUser(fetched);
        }
      } catch (error) {
        if (!isCancelled) {
          const parsed = parseAdminUserApiError(error, 'Không thể tải chi tiết người dùng.');
          setErrorMessage(parsed.message);
        }
      } finally {
        if (!isCancelled) {
          setIsLoading(false);
        }
      }
    };

    void loadDetail();

    return () => {
      isCancelled = true;
    };
  }, [props.initialUser.id]);

  const isAdminRole = detailUser.role?.id === 1;
  const isActiveStatus = detailUser.status?.id === 1;

  return (
    <Modal
      isOpen
      onClose={props.onClose}
      size="md"
      title={`Chi tiết người dùng #${detailUser.id}`}
      subtitle={detailUser.email ?? undefined}
      footer={
        <div className="flex items-center justify-end gap-2.5">
          <Button variant="secondary" size="sm" onClick={props.onClose}>
            Đóng
          </Button>
          <Button
            variant="primary"
            size="sm"
            className="border-[#0E7C6B]! bg-[#0E7C6B]! hover:bg-[#0A5F52]!"
            onClick={() => {
              props.onClose();
              props.onRequestEdit(detailUser);
            }}
          >
            Chỉnh sửa
          </Button>
        </div>
      }
    >
      {errorMessage && (
        <div className="mb-4">
          <InlineAlert variant="warning" message={errorMessage} />
        </div>
      )}

      {isLoading && (
        <div className="mb-4 text-xs font-semibold text-[#5B6170]">
          Đang đồng bộ dữ liệu chi tiết từ máy chủ...
        </div>
      )}

      <div className="flex flex-col gap-5">
        <div className="flex items-center gap-3.5 rounded-2xl border border-[#EFECE6] bg-[#FAF9F5] p-4">
          <AdminUserAvatar user={detailUser} sizePx={56} />
          <div className="min-w-0 flex-1">
            <div className="truncate text-base font-bold text-[#1C1F26]">
              {resolveUserDisplayName(detailUser)}
            </div>
            <div className="truncate text-xs text-[#5B6170]">{detailUser.email ?? '—'}</div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  isAdminRole ? 'bg-[#ECEEFB] text-[#3B44B0]' : 'bg-[#EFECE6] text-[#5B6170]'
                }`}
              >
                {isAdminRole ? 'Admin (1)' : 'User (2)'}
              </span>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  isActiveStatus ? 'bg-[#E2F1EE] text-[#0A5F52]' : 'bg-[#FCE8E2] text-[#B5432C]'
                }`}
              >
                {isActiveStatus ? 'Active (1)' : 'Inactive (2)'}
              </span>
              <span className="rounded-full bg-[#ECEEFB] px-2.5 py-0.5 text-[11px] font-semibold text-[#3B44B0]">
                {detailUser.subscriptionTier}
              </span>
            </div>
          </div>
        </div>

        <UserDetailFieldsGrid user={detailUser} />
      </div>
    </Modal>
  );
};

/**
 * Renders the User Detail modal, fetching fresh data from `GET /api/v1/users/:id` when opened.
 *
 * @param props - Selected user snapshot, close handler, and quick-edit callback.
 * @returns Detail dialog when a user is selected, or `null`.
 */
export const AdminUserDetailModal = (props: {
  user: UserItem | null;
  onClose: () => void;
  onRequestEdit: (user: UserItem) => void;
}) => {
  if (!props.user) {
    return null;
  }

  return (
    <DetailModalBody
      key={props.user.id}
      initialUser={props.user}
      onClose={props.onClose}
      onRequestEdit={props.onRequestEdit}
    />
  );
};
