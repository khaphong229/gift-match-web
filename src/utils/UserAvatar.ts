type AvatarSource = {
  photo?: { path?: string | null } | null;
  avatarUrl?: string | null;
};

/**
 * Chọn URL ảnh đại diện để hiển thị: ưu tiên `avatarUrl` làm nguồn chính,
 * sau đó mới fallback về `photo.path`.
 *
 * @param user - Người dùng có thể có `avatarUrl` và/hoặc `photo`.
 * @returns URL ảnh, hoặc `null` khi không có ảnh nào.
 */
export const resolveAvatarUrl = (user: AvatarSource | null | undefined): string | null => {
  const avatarUrl = user?.avatarUrl?.trim();
  if (avatarUrl) {
    return avatarUrl;
  }
  const photoPath = user?.photo?.path?.trim();
  return photoPath && photoPath.length > 0 ? photoPath : null;
};
