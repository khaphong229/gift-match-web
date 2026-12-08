'use client';

import { useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { recipientGiftApi } from '../services/recipientGiftApi';
import { fetchRecipients } from '../slices/recipientSlice';
import type { ProductRecipientGiftStatus } from '../types';

const EMPTY_STATUS: ProductRecipientGiftStatus = {
  savedGiftIdByRecipient: {},
  lastGiftedDateByRecipient: {},
};

/**
 * Người nhận của tài khoản và trạng thái của một sản phẩm với từng người (đang lưu / đã tặng).
 *
 * @param productId - ID sản phẩm đang xem.
 * @returns Danh sách người nhận, trạng thái sản phẩm và hàm tải lại sau khi lưu.
 */
export const useProductRecipientGifts = (productId: number) => {
  const dispatch = useAppDispatch();
  const recipients = useAppSelector((state) => state.recipient.items);
  const [status, setStatus] = useState<ProductRecipientGiftStatus>(EMPTY_STATUS);
  const [version, setVersion] = useState(0);

  useEffect(() => {
    void dispatch(fetchRecipients());
  }, [dispatch]);

  useEffect(() => {
    let isActive = true;
    const load = async () => {
      const data = await recipientGiftApi.getProductStatus(productId);
      if (isActive) {
        setStatus(data);
      }
    };
    void load();
    return () => {
      isActive = false;
    };
  }, [productId, version]);

  const savedRecipients = recipients.filter(
    (recipient) => status.savedGiftIdByRecipient[recipient.id] !== undefined,
  );

  return {
    recipients,
    status,
    savedRecipients,
    reload: () => {
      setVersion((current) => current + 1);
    },
  };
};
