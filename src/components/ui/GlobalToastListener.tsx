/**
 * Component GlobalToastListener: Tự động hiển thị Toast lưu trong sessionStorage sau khi chuyển trang.
 */

'use client';

import { useEffect } from 'react';
import { toast } from './Toast';

const STORED_TOAST_KEY = 'giftmatch_toast';

type StoredToast = {
  title?: string;
  message: string;
  variant?: 'success' | 'error' | 'warning' | 'info';
};

const isStoredToast = (val: unknown): val is StoredToast =>
  typeof val === 'object' && val !== null && 'message' in val && typeof val.message === 'string';

/**
 * Đọc thông báo flash trong sessionStorage và hiển thị bằng `toast`.
 *
 * @returns `null`, component chỉ có tác dụng phụ.
 */
export const GlobalToastListener = () => {
  useEffect(() => {
    const stored = sessionStorage.getItem(STORED_TOAST_KEY);
    if (!stored) {
      return;
    }
    sessionStorage.removeItem(STORED_TOAST_KEY);
    const parsed: unknown = JSON.parse(stored);
    if (isStoredToast(parsed)) {
      toast({
        variant: parsed.variant ?? 'success',
        title: parsed.title,
        message: parsed.message,
        autoHideMs: 4000,
      });
    }
  }, []);

  return null;
};
