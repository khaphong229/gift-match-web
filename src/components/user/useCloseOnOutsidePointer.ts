'use client';

import { useEffect, useRef } from 'react';

/**
 * Đóng menu thả xuống khi người dùng bấm ra ngoài vùng chứa hoặc nhấn Escape.
 *
 * @param options - Trạng thái mở và hàm đóng menu.
 * @param options.isOpen - Menu đang mở hay không.
 * @param options.onClose - Hàm đóng menu.
 * @returns Ref gắn vào phần tử bao quanh nút mở và menu.
 */
export const useCloseOnOutsidePointer = (options: { isOpen: boolean; onClose: () => void }) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const { isOpen, onClose } = options;

  useEffect(() => {
    const handlePointerDown = (event: PointerEvent) => {
      if (
        containerRef.current &&
        event.target instanceof Node &&
        !containerRef.current.contains(event.target)
      ) {
        onClose();
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    if (isOpen) {
      document.addEventListener('pointerdown', handlePointerDown);
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  return containerRef;
};
