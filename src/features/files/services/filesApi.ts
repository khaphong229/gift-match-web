import type { UserPhoto } from '@/features/auth/types';
import { axiosClient } from '@/libs/AxiosClient';

const ALLOWED_IMAGE_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'gif', 'webp']);

/** Giới hạn dung lượng ảnh, khớp `file.maxFileSize` của user-service (5MB). */
const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024;

/**
 * Kiểm tra file ảnh trước khi tải lên, theo đúng quy tắc của backend.
 *
 * @param file - File người dùng chọn.
 * @returns Thông báo lỗi, hoặc `null` khi file hợp lệ.
 */
export const validateImageFile = (file: File): string | null => {
  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (!ALLOWED_IMAGE_EXTENSIONS.has(extension)) {
    return 'Chỉ hỗ trợ ảnh JPG, PNG, GIF hoặc WEBP';
  }
  if (file.size > MAX_IMAGE_SIZE_BYTES) {
    return 'Ảnh tối đa 5MB';
  }
  return null;
};

export const filesApi = {
  /**
   * Tải một ảnh lên user-service (`POST /files/upload`, field `file`).
   *
   * @param file - Ảnh cần tải lên.
   * @returns Mã file và URL ảnh để gán vào `avatarUrl` (và `photo`).
   */
  async uploadImage(file: File): Promise<UserPhoto> {
    const formData = new FormData();
    formData.append('file', file);
    const response = await axiosClient.post<{ file: UserPhoto }>('/files/upload', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return response.data.file;
  },
};
