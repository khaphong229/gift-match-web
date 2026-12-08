/**
 * Quà theo người nhận — user-service `/api/v1/recipients/:recipientId/gifts`.
 *
 * Chủ sở hữu lấy từ JWT phía backend; người nhận của tài khoản khác trả 404.
 * Tên, ảnh, giá sản phẩm do backend tự chụp lại từ catalog nên khi lưu chỉ gửi `productId`.
 */

import { axiosClient } from '@/libs/AxiosClient';
import type {
  MarkRecipientGiftGiftedPayload,
  ProductRecipientGiftStatus,
  RecipientGift,
  SaveRecipientGiftPayload,
} from '../types';

/** Dữ liệu backend trả về; `recipientId` là số */
type BackendRecipientGift = Omit<RecipientGift, 'recipientId'> & { recipientId: number };

const toRecipientGift = (gift: BackendRecipientGift): RecipientGift => ({
  ...gift,
  recipientId: String(gift.recipientId),
});

const giftsPath = (recipientId: string) => `/v1/recipients/${recipientId}/gifts`;

export const recipientGiftApi = {
  /**
   * Lấy toàn bộ quà (đã lưu và đã tặng) của một người nhận.
   *
   * @param recipientId - ID người nhận.
   * @returns Danh sách quà, món tặng gần nhất trước.
   */
  async list(recipientId: string) {
    const response = await axiosClient.get<BackendRecipientGift[]>(giftsPath(recipientId));
    return response.data.map(toRecipientGift);
  },

  /**
   * Lưu một sản phẩm để tặng người nhận.
   *
   * @param recipientId - ID người nhận.
   * @param payload - Sản phẩm, dịp và nguồn lưu.
   * @returns Món quà vừa lưu.
   */
  async save(recipientId: string, payload: SaveRecipientGiftPayload) {
    const response = await axiosClient.post<BackendRecipientGift>(
      `${giftsPath(recipientId)}/saved`,
      payload,
    );
    return toRecipientGift(response.data);
  },

  /**
   * Chuyển một món đã lưu sang đã tặng.
   *
   * @param recipientId - ID người nhận.
   * @param giftId - ID món quà.
   * @param payload - Ngày tặng, giá thực trả, dịp và ghi chú.
   * @returns Món quà sau khi cập nhật.
   */
  async markGifted(recipientId: string, giftId: number, payload: MarkRecipientGiftGiftedPayload) {
    const response = await axiosClient.patch<BackendRecipientGift>(
      `${giftsPath(recipientId)}/${giftId}/mark-gifted`,
      payload,
    );
    return toRecipientGift(response.data);
  },

  /**
   * Xoá một món: bỏ lưu (SAVED) hoặc xoá khỏi lịch sử khi bấm nhầm (GIFTED).
   *
   * @param recipientId - ID người nhận.
   * @param giftId - ID món quà.
   */
  async remove(recipientId: string, giftId: number) {
    await axiosClient.delete(`${giftsPath(recipientId)}/${giftId}`);
  },

  /**
   * Trạng thái của một sản phẩm với các người nhận: ai đang lưu, ai đã từng được tặng.
   *
   * @param productId - ID sản phẩm.
   * @returns Dòng quà đang lưu và ngày tặng gần nhất, theo người nhận.
   */
  async getProductStatus(productId: number): Promise<ProductRecipientGiftStatus> {
    const response = await axiosClient.get<ProductRecipientGiftStatus>(
      '/v1/recipients/gifts/saved-status',
      { params: { productId } },
    );
    return {
      savedGiftIdByRecipient: response.data.savedGiftIdByRecipient,
      lastGiftedDateByRecipient: response.data.lastGiftedDateByRecipient,
    };
  },
};
