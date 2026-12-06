/**
 * API Service cho feature Wishlist (M08) — user-service `/api/v1/wishlists`.
 *
 * Chủ wishlist lấy từ JWT phía backend nên không gửi `userId`.
 * Trang công khai `/w/{token}` gọi `getPublic` không cần đăng nhập.
 */

import { axiosClient } from '@/libs/AxiosClient';
import type { MyWishlist, PublicWishlist, WishlistItem, WishlistShareStatus } from '../types';

/** Tập hợp các hàm gọi API wishlist */
export const wishlistApi = {
  /**
   * Lấy wishlist của người dùng hiện tại kèm trạng thái chia sẻ.
   *
   * @returns Danh sách món quà và trạng thái link chia sẻ.
   */
  async getMine(): Promise<MyWishlist> {
    const response = await axiosClient.get<MyWishlist>('/v1/wishlists/me');
    return response.data;
  },

  /**
   * Thêm sản phẩm vào wishlist.
   *
   * @param productId - ID sản phẩm trong catalog.
   * @returns Món quà vừa lưu.
   */
  async addItem(productId: number): Promise<WishlistItem> {
    const response = await axiosClient.post<WishlistItem>('/v1/wishlists/items', { productId });
    return response.data;
  },

  /**
   * Xóa sản phẩm khỏi wishlist.
   *
   * @param productId - ID sản phẩm cần xóa.
   */
  async removeItem(productId: number): Promise<void> {
    await axiosClient.delete(`/v1/wishlists/items/${productId}`);
  },

  /**
   * Bật chia sẻ công khai. Mỗi lần bật sinh token mới, link cũ hết hiệu lực.
   *
   * @param publicTitle - Tiêu đề hiển thị trên trang công khai (tùy chọn).
   * @returns Trạng thái chia sẻ mới.
   */
  async enableShare(publicTitle?: string): Promise<WishlistShareStatus> {
    const title = publicTitle?.trim();
    const response = await axiosClient.post<WishlistShareStatus>(
      '/v1/wishlists/share',
      title ? { publicTitle: title } : {},
    );
    return response.data;
  },

  /**
   * Tắt chia sẻ công khai, link hiện tại hết hiệu lực ngay.
   *
   * @returns Trạng thái chia sẻ sau khi tắt.
   */
  async disableShare(): Promise<WishlistShareStatus> {
    const response = await axiosClient.delete<WishlistShareStatus>('/v1/wishlists/share');
    return response.data;
  },

  /**
   * Xem wishlist công khai qua token, không cần đăng nhập.
   *
   * @param token - Token trong link `/w/{token}`.
   * @returns Tên chủ wishlist, tiêu đề và danh sách món quà.
   */
  async getPublic(token: string): Promise<PublicWishlist> {
    const response = await axiosClient.get<PublicWishlist>(
      `/v1/wishlists/public/${encodeURIComponent(token)}`,
    );
    return response.data;
  },
};
