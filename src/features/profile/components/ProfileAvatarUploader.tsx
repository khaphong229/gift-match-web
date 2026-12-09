'use client';

import { useRef, useState } from 'react';
import { AppIcon } from '@/components/icons';
import { InitialsAvatar, toast } from '@/components/ui';
import { updateMyProfile } from '@/features/auth/slices/authSlice';
import type { AuthUser } from '@/features/auth/types';
import { filesApi, validateImageFile } from '@/features/files/services/filesApi';
import { useAppDispatch } from '@/stores/hooks';
import { resolveAvatarUrl } from '@/utils/UserAvatar';

/**
 * Hiển thị ảnh đại diện và nút "Đổi ảnh đại diện" ở trang tài khoản:
 * tải ảnh lên `POST /files/upload`, sau đó gọi `PATCH /auth/me` với `avatarUrl = path`.
 *
 * @param props - Người dùng đang đăng nhập và thông tin tên/gói hiển thị bên cạnh avatar.
 * @returns Khối avatar kèm nút chọn ảnh mới.
 */
export const ProfileAvatarUploader = (props: { user: AuthUser; children?: React.ReactNode }) => {
  const dispatch = useAppDispatch();
  const inputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);

  const openFilePicker = () => {
    if (!isUploading) {
      inputRef.current?.click();
    }
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    // Cho phép chọn lại cùng một file ở lần sau
    event.target.value = '';
    if (!file) {
      return;
    }

    const validationError = validateImageFile(file);
    if (validationError) {
      toast.error('Không thể đổi ảnh đại diện', { message: validationError });
      return;
    }

    setIsUploading(true);
    try {
      const uploaded = await filesApi.uploadImage(file);
      const result = await dispatch(updateMyProfile({ avatarUrl: uploaded.path }));
      if (result.meta.requestStatus === 'fulfilled') {
        toast.success('Đã cập nhật ảnh đại diện');
      } else {
        toast.error('Không thể đổi ảnh đại diện', {
          message: typeof result.payload === 'string' ? result.payload : undefined,
        });
      }
    } catch {
      toast.error('Không thể tải ảnh lên');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center gap-3">
        <div className="relative shrink-0">
          <InitialsAvatar
            initials={props.user.initials}
            imageUrl={resolveAvatarUrl(props.user)}
            alt={props.user.name}
            size="lg"
            bgColor="#FDE8E1"
            textColor="#D95D4C"
          />
          <button
            type="button"
            aria-hidden="true"
            tabIndex={-1}
            disabled={isUploading}
            onClick={openFilePicker}
            className="absolute -right-1 -bottom-1 flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-gm-primary text-white shadow-sm transition-colors hover:bg-gm-primary-ink disabled:pointer-events-none disabled:opacity-60"
          >
            <AppIcon
              name={isUploading ? 'upload' : 'image'}
              size={13}
              className={isUploading ? 'animate-pulse' : ''}
            />
          </button>
        </div>

        {props.children && <div className="min-w-0 flex-1">{props.children}</div>}
      </div>

      <button
        type="button"
        disabled={isUploading}
        onClick={openFilePicker}
        className="inline-flex h-8 w-full cursor-pointer items-center justify-center gap-1.5 rounded-xl border border-gm-outline bg-gm-canvas px-3 text-xs font-semibold text-gm-ink transition-colors hover:border-gm-primary/50 hover:text-gm-primary-ink disabled:cursor-not-allowed disabled:opacity-60"
      >
        <AppIcon
          name={isUploading ? 'upload' : 'image'}
          size={14}
          className={isUploading ? 'animate-pulse text-gm-primary' : 'text-gm-primary'}
        />
        <span>{isUploading ? 'Đang tải ảnh...' : 'Đổi ảnh đại diện'}</span>
      </button>

      <input
        ref={inputRef}
        id="profile-avatar-input"
        type="file"
        accept="image/jpeg,image/png,image/gif,image/webp"
        disabled={isUploading}
        onChange={(event) => {
          void handleFileChange(event);
        }}
        className="sr-only"
      />
    </div>
  );
};
