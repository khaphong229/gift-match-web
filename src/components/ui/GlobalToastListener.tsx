/**
 * Component GlobalToastListener: Tự động lắng nghe và hiển thị Toast từ sessionStorage sau khi chuyển trang.
 */

'use client';

import { useEffect, useState } from 'react';
import { Toast } from './Toast';

type StoredToast = {
  title?: string;
  message: string;
  variant?: 'success' | 'error' | 'warning' | 'info';
};

const isStoredToast = (val: unknown): val is StoredToast => {
  if (typeof val !== 'object' || val === null || !('message' in val)) {
    return false;
  }
  const candidate = val;
  return typeof candidate.message === 'string';
};

/**
 * Component lắng nghe thông báo Toast flash lưu trong sessionStorage.
 *
 * @returns Toast component nếu có thông báo lưu trữ.
 */
export const GlobalToastListener = () => {
  const [toastData, setToastData] = useState<StoredToast | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      if (typeof window !== 'undefined') {
        const stored = sessionStorage.getItem('giftmatch_toast');
        if (stored) {
          try {
            const parsed: unknown = JSON.parse(stored);
            if (isStoredToast(parsed)) {
              setToastData(parsed);
            }
          } finally {
            sessionStorage.removeItem('giftmatch_toast');
          }
        }
      }
    }, 50);

    return () => {
      clearTimeout(timer);
    };
  }, []);

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    if (toastData) {
      timer = setTimeout(() => {
        setToastData(null);
      }, 4000);
    }

    return () => {
      if (timer) {
        clearTimeout(timer);
      }
    };
  }, [toastData]);

  if (!toastData) {
    return null;
  }

  return (
    <Toast
      isOpen={Boolean(toastData)}
      variant={toastData.variant ?? 'success'}
      title={toastData.title}
      message={toastData.message}
      onClose={() => {
        setToastData(null);
      }}
    />
  );
};
