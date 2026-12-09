'use client';

import { useState } from 'react';
import { AppIcon } from '@/components/icons';
import type { UserPhoto } from '@/features/auth/types';
import { filesApi, validateImageFile } from '@/features/files/services/filesApi';

/**
 * Ô chọn ảnh đại diện trong form Admin: tải ảnh lên `POST /files/upload` rồi trả `id` và `path` về form.
 *
 * @param props - Ảnh hiện tại, cờ xoá ảnh, lỗi của trường và các hàm cập nhật form.
 * @returns Khung xem trước ảnh kèm nút chọn ảnh và tuỳ chọn xoá ảnh.
 */
export const AdminUserPhotoField = (props: {
  existingPhotoUrl: string | null;
  removePhoto: boolean;
  canRemove: boolean;
  error?: string;
  onUploaded: (photo: UserPhoto) => void;
  onRemoveChange: (removePhoto: boolean) => void;
}) => {
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  const previewUrl = props.removePhoto ? null : (uploadedUrl ?? props.existingPhotoUrl);
  const errorMessage = uploadError ?? props.error;

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) {
      return;
    }

    const validationError = validateImageFile(file);
    if (validationError) {
      setUploadError(validationError);
      return;
    }

    setUploadError(null);
    setIsUploading(true);
    try {
      const photo = await filesApi.uploadImage(file);
      setUploadedUrl(photo.path);
      props.onRemoveChange(false);
      props.onUploaded(photo);
    } catch {
      setUploadError('Không thể tải ảnh lên');
    } finally {
      setIsUploading(false);
    }
  };

  return (
    <div className="flex flex-col gap-2">
      {/* `relative` giữ input sr-only trong vùng cuộn của Modal; thiếu nó, focus sẽ cuộn cả khung dialog thành trắng */}
      <div className="relative flex items-center gap-3">
        {previewUrl ? (
          <button
            type="button"
            aria-label="Xem ảnh đại diện"
            onClick={() => {
              setIsPreviewOpen(true);
            }}
            className="h-20 w-20 shrink-0 cursor-zoom-in overflow-hidden rounded-full border border-gm-outline bg-gm-canvas transition-opacity hover:opacity-85"
          >
            {/* oxlint-disable-next-line nextjs/no-img-element */}
            <img
              src={previewUrl}
              alt=""
              width={80}
              height={80}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          </button>
        ) : (
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border border-gm-outline bg-gm-canvas">
            <AppIcon name="user" size={28} className="text-gm-ink-muted" />
          </div>
        )}
        <label
          htmlFor="admin-user-photo"
          className={`inline-flex h-9 items-center gap-1.5 rounded-full border border-gm-outline bg-white px-3.5 text-xs font-semibold text-gm-ink transition-colors hover:border-gm-primary/50 hover:bg-gm-primary-soft/50 ${isUploading ? 'pointer-events-none opacity-60' : 'cursor-pointer'}`}
        >
          <AppIcon name="upload" size={14} className="text-gm-primary" />
          {isUploading ? 'Đang tải ảnh...' : 'Chọn ảnh'}
        </label>
        <input
          id="admin-user-photo"
          type="file"
          accept="image/jpeg,image/png,image/gif,image/webp"
          disabled={isUploading}
          aria-invalid={Boolean(errorMessage)}
          onChange={(event) => {
            void handleFileChange(event);
          }}
          className="sr-only"
        />
      </div>

      {errorMessage ? (
        <p className="text-xs font-medium text-gm-error">{errorMessage}</p>
      ) : (
        <p className="text-xs text-gm-ink-muted">JPG, PNG, GIF hoặc WEBP, tối đa 5MB.</p>
      )}

      {props.canRemove && (
        <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-[#B5432C]">
          <input
            type="checkbox"
            checked={props.removePhoto}
            onChange={(event) => {
              props.onRemoveChange(event.target.checked);
            }}
            className="h-4 w-4 cursor-pointer accent-[#B5432C]"
          />
          <span>Xoá ảnh đại diện hiện tại</span>
        </label>
      )}

      {isPreviewOpen && previewUrl && (
        <button
          type="button"
          aria-label="Đóng ảnh xem trước"
          autoFocus
          onClick={() => {
            setIsPreviewOpen(false);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              // Chặn Escape lan tới Modal chứa form, để chỉ đóng ảnh xem trước.
              event.stopPropagation();
              setIsPreviewOpen(false);
            }
          }}
          className="fixed inset-0 z-60 flex animate-gm-fade-in cursor-zoom-out items-center justify-center bg-[#23272D]/80 p-6 backdrop-blur-xs motion-reduce:animate-none"
        >
          {/* oxlint-disable-next-line nextjs/no-img-element */}
          <img
            src={previewUrl}
            alt="Ảnh đại diện phóng to"
            referrerPolicy="no-referrer"
            className="max-h-[85vh] max-w-[85vw] rounded-2xl object-contain shadow-[0_24px_64px_rgba(0,0,0,0.35)]"
          />
        </button>
      )}
    </div>
  );
};
