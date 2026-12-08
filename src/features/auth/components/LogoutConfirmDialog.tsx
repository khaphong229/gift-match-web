'use client';

import { useEffect, useId, useRef } from 'react';
import { AppIcon } from '@/components/icons';

type OpenLogoutConfirmDialogProps = {
  title: string;
  description: string;
  onConfirm: () => void;
  onCancel: () => void;
};

const OpenLogoutConfirmDialog = (props: OpenLogoutConfirmDialogProps) => {
  const titleId = useId();
  const descriptionId = useId();
  const cancelButtonRef = useRef<HTMLButtonElement>(null);
  const onCancelRef = useRef(props.onCancel);

  useEffect(() => {
    onCancelRef.current = props.onCancel;
  });

  useEffect(() => {
    cancelButtonRef.current?.focus();

    const { body } = document;
    const previousOverflow = body.style.overflow;
    const previousPaddingRight = body.style.paddingRight;
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      body.style.paddingRight = `${scrollbarWidth}px`;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onCancelRef.current();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      body.style.overflow = previousOverflow;
      body.style.paddingRight = previousPaddingRight;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      <button
        type="button"
        tabIndex={-1}
        aria-label="Đóng"
        onClick={props.onCancel}
        className="fixed inset-0 animate-gm-fade-in cursor-pointer bg-[#23272D]/55 backdrop-blur-xs motion-reduce:animate-none"
      />

      <dialog
        open
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        className="relative z-10 m-0 w-full max-w-[400px] animate-gm-modal-in rounded-3xl border border-gm-outline bg-white p-6 text-gm-ink shadow-[0_24px_64px_rgba(28,31,38,0.18)] motion-reduce:animate-none"
      >
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-3.5">
          <div className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[#FEECEC] text-gm-error">
            <AppIcon name="logout" size={19} />
          </div>

          <h2 id={titleId} className="text-lg leading-6 font-bold tracking-tight text-gm-ink">
            {props.title}
          </h2>

          <div className="col-span-2 mt-2 min-w-0 sm:col-span-1 sm:col-start-2 sm:mt-1">
            <p id={descriptionId} className="text-sm/6 text-pretty text-gm-ink-secondary">
              {props.description}
            </p>
          </div>
        </div>

        <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <button
            ref={cancelButtonRef}
            type="button"
            onClick={props.onCancel}
            className="inline-flex h-10 cursor-pointer items-center justify-center rounded-full border border-gm-outline bg-gm-canvas px-5 text-sm font-bold text-gm-ink transition-colors outline-none hover:bg-[#F3EFE6] focus-visible:border-gm-primary focus-visible:ring-4 focus-visible:ring-gm-primary/15 active:scale-[0.98]"
          >
            Huỷ
          </button>
          <button
            type="button"
            onClick={props.onConfirm}
            className="inline-flex h-10 cursor-pointer items-center justify-center rounded-full border border-[#C83E3B] bg-[#C83E3B] px-5 text-sm font-bold text-white shadow-xs transition-colors outline-none hover:bg-[#B03230] focus-visible:ring-4 focus-visible:ring-[#C83E3B]/20 active:scale-[0.98]"
          >
            Đăng xuất
          </button>
        </div>
      </dialog>
    </div>
  );
};

/**
 * Hộp thoại xác nhận trước khi đăng xuất theo khuôn alertdialog gọn nhẹ, gồm nút "Huỷ" và "Đăng xuất".
 *
 * @param props - Trạng thái mở, tiêu đề/mô tả tuỳ chọn và các hàm xử lý xác nhận/huỷ.
 * @returns Hộp thoại xác nhận đăng xuất hoặc `null` khi đóng.
 */
export const LogoutConfirmDialog = (props: {
  isOpen: boolean;
  title?: string;
  description?: string;
  onConfirm: () => void;
  onCancel: () => void;
}) => {
  if (!props.isOpen) {
    return null;
  }

  return (
    <OpenLogoutConfirmDialog
      title={props.title ?? 'Đăng xuất khỏi tài khoản?'}
      description={
        props.description ??
        'Phiên đăng nhập hiện tại sẽ kết thúc. Bạn có thể đăng nhập lại bất cứ lúc nào để tiếp tục sử dụng GiftMatch.'
      }
      onConfirm={props.onConfirm}
      onCancel={props.onCancel}
    />
  );
};
