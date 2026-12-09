'use client';

import { useEffect, useState } from 'react';
import { AdminDetailList } from '@/components/admin';
import { Badge, Button, InlineAlert, Modal } from '@/components/ui';
import { adminUsersApi, parseAdminUserApiError } from '../services/adminUsersApi';
import type { UserItem } from '../types';
import { formatUserDate, formatUserGender, resolveUserDisplayName } from '../utils/userFormatters';
import { AdminUserAvatar } from './AdminUserAvatar';

const formatUserProvider = (provider: string): string => {
  const normalized = provider.trim().toLowerCase();
  if (normalized === 'email') {
    return 'Email & Mật khẩu';
  }
  if (normalized === 'google') {
    return 'Google';
  }
  if (normalized === 'facebook') {
    return 'Facebook';
  }
  if (normalized === 'apple') {
    return 'Apple';
  }
  return provider || '—';
};

const UserDetailSections = (props: { user: UserItem }) => (
  <div className="flex flex-col gap-5">
    <AdminDetailList
      title="Thông tin cá nhân"
      fields={[
        { label: 'Họ', value: props.user.lastName ?? '—' },
        { label: 'Tên', value: props.user.firstName ?? '—' },
        { label: 'Số điện thoại', value: props.user.phone ?? '—' },
        { label: 'Ngày sinh', value: formatUserDate(props.user.birthDate) },
        { label: 'Giới tính', value: formatUserGender(props.user.gender) },
        { label: 'Mã giới thiệu', value: props.user.referredByCode ?? '—' },
      ]}
    />
    <AdminDetailList
      title="Tài khoản"
      fields={[
        { label: 'Đăng nhập bằng', value: formatUserProvider(props.user.provider) },
        {
          label: 'Thiết lập ban đầu',
          value: props.user.isOnboarded ? 'Đã hoàn tất' : 'Chưa hoàn tất',
        },
        { label: 'Hạn mức người nhận', value: String(props.user.maxRecipientsQuota) },
        { label: 'Ngày tạo', value: formatUserDate(props.user.createdAt) },
        { label: 'Cập nhật lần cuối', value: formatUserDate(props.user.updatedAt) },
      ]}
    />
  </div>
);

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
        <div className="mb-4 flex items-center gap-2 text-xs font-medium text-[#7C8293]">
          <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-gm-primary border-t-transparent" />
          Đang tải dữ liệu mới nhất...
        </div>
      )}

      <div className="flex flex-col gap-6">
        <div className="flex items-center gap-4 rounded-2xl bg-gradient-to-br from-gm-primary-soft to-gm-canvas p-4 sm:p-5">
          <AdminUserAvatar user={detailUser} sizePx={56} />
          <div className="min-w-0 flex-1">
            <div className="truncate text-base font-bold text-[#1C1F26]">
              {resolveUserDisplayName(detailUser)}
            </div>
            <div className="truncate text-xs text-[#5B6170]">{detailUser.email ?? '—'}</div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <Badge variant={isAdminRole ? 'primary' : 'neutral'}>
                {isAdminRole ? 'Admin' : 'User'}
              </Badge>
              <Badge variant={isActiveStatus ? 'success' : 'neutral'}>
                {isActiveStatus ? 'Hoạt động' : 'Đã khoá'}
              </Badge>
              <Badge variant="neutral">{detailUser.subscriptionTier}</Badge>
            </div>
          </div>
        </div>

        <UserDetailSections user={detailUser} />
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
