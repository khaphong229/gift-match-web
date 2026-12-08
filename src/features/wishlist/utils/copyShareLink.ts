import { toast } from '@/components/ui';

/**
 * Sao chép link wishlist vào clipboard và báo kết quả bằng toast.
 *
 * @param url - Link cần sao chép.
 */
export const copyShareLink = async (url: string) => {
  try {
    await navigator.clipboard.writeText(url);
    toast.success('Đã sao chép link');
  } catch {
    toast.error('Không sao chép được', { message: 'Hãy chọn link và sao chép thủ công.' });
  }
};

/**
 * Bỏ giao thức khỏi link để hiển thị gọn.
 *
 * @param url - Link đầy đủ.
 * @returns Link không có `https://`.
 */
export const formatShortShareUrl = (url: string) => url.replace(/^https?:\/\//u, '');
