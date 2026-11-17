/**
 * Component Toast: Thông báo nổi (Toast notification) chuẩn GiftMatch States Kit.
 */

'use client';

import type * as React from 'react';
import { InlineAlert } from './InlineAlert';

/**
 * Hiển thị thông báo nổi Toast cố định phía trên màn hình.
 *
 * @param props - Thuộc tính cấu hình thông báo Toast.
 * @returns Component React hiển thị Toast nổi hoặc null khi đóng.
 */
export const Toast = (props: {
  isOpen: boolean;
  variant?: 'success' | 'error' | 'warning' | 'info';
  title?: string;
  message: React.ReactNode;
  onClose?: () => void;
  className?: string;
}) => {
  if (!props.isOpen) {
    return null;
  }

  return (
    <output
      aria-live="polite"
      className={`pointer-events-auto fixed top-5 left-1/2 z-[99999] block w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 transition-all duration-300 ease-out sm:top-6 sm:max-w-md ${
        props.className ?? ''
      }`}
    >
      <InlineAlert
        variant={props.variant ?? 'success'}
        title={props.title}
        message={props.message}
        onClose={props.onClose}
        className="shadow-[0_12px_36px_rgba(28,31,38,0.2),0_2px_8px_rgba(28,31,38,0.08)] backdrop-blur-xs"
      />
    </output>
  );
};
