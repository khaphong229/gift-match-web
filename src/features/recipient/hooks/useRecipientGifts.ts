'use client';

import { useEffect, useState } from 'react';
import { toast } from '@/components/ui';
import { normalizeApiError } from '@/libs/AxiosClient';
import { recipientGiftApi } from '../services/recipientGiftApi';
import type { MarkRecipientGiftGiftedPayload, RecipientGift } from '../types';

/**
 * Dữ liệu và thao tác cho hai tab "Quà đã lưu" và "Lịch sử đã tặng" của một người nhận.
 *
 * @param recipientId - ID người nhận.
 * @returns Danh sách quà, trạng thái tải và các hàm đánh dấu đã tặng, xoá, lưu để tặng lại.
 */
export const useRecipientGifts = (recipientId: string) => {
  const [gifts, setGifts] = useState<RecipientGift[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [busyGiftId, setBusyGiftId] = useState<number | null>(null);

  useEffect(() => {
    let isActive = true;
    const load = async () => {
      try {
        const data = await recipientGiftApi.list(recipientId);
        if (isActive) {
          setGifts(data);
        }
      } catch (error) {
        if (isActive) {
          setLoadError(normalizeApiError(error).message);
        }
      } finally {
        if (isActive) {
          setIsLoading(false);
        }
      }
    };
    void load();
    return () => {
      isActive = false;
    };
  }, [recipientId]);

  const savedGifts = gifts.filter((gift) => gift.status === 'SAVED');
  const giftedGifts = gifts
    .filter((gift) => gift.status === 'GIFTED')
    .toSorted((a, b) => (b.giftedDate ?? '').localeCompare(a.giftedDate ?? ''));
  const savedProductIds = new Set(savedGifts.map((gift) => gift.productId));

  const markGifted = async (giftId: number, payload: MarkRecipientGiftGiftedPayload) => {
    setBusyGiftId(giftId);
    try {
      const updated = await recipientGiftApi.markGifted(recipientId, giftId, payload);
      setGifts((current) => current.map((gift) => (gift.id === giftId ? updated : gift)));
      toast.success('Đã chuyển sang lịch sử đã tặng');
      return true;
    } catch (error) {
      toast.error('Không đánh dấu được', { message: normalizeApiError(error).message });
      return false;
    } finally {
      setBusyGiftId(null);
    }
  };

  const removeGift = async (gift: RecipientGift) => {
    setBusyGiftId(gift.id);
    try {
      await recipientGiftApi.remove(recipientId, gift.id);
      setGifts((current) => current.filter((item) => item.id !== gift.id));
      toast.success(gift.status === 'SAVED' ? 'Đã bỏ lưu món quà' : 'Đã xoá khỏi lịch sử');
      return true;
    } catch (error) {
      toast.error('Không xoá được', { message: normalizeApiError(error).message });
      return false;
    } finally {
      setBusyGiftId(null);
    }
  };

  const saveAgain = async (gift: RecipientGift) => {
    setBusyGiftId(gift.id);
    try {
      const saved = await recipientGiftApi.save(recipientId, {
        productId: gift.productId,
        occasion: gift.occasion ?? undefined,
      });
      setGifts((current) => [saved, ...current]);
      toast.success('Đã lưu để tặng lại', { message: 'Món quà nằm trong tab Quà đã lưu.' });
    } catch (error) {
      toast.error('Không lưu được', { message: normalizeApiError(error).message });
    } finally {
      setBusyGiftId(null);
    }
  };

  return {
    savedGifts,
    giftedGifts,
    savedProductIds,
    isLoading,
    loadError,
    busyGiftId,
    markGifted,
    removeGift,
    saveAgain,
  };
};
