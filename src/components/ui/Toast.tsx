/**
 * Hệ thống Toast dùng chung của GiftMatch.
 *
 * - Gọi trực tiếp: `toast.success('Đã lưu', { message: 'Cập nhật thành công.' })`.
 * - Khai báo: `<Toast isOpen variant="error" title="..." message="..." onClose={...} />`.
 * - `ToastViewport` được đặt một lần ở `RootLayout`.
 */

'use client';

import type * as React from 'react';
import { useEffect, useId, useRef, useSyncExternalStore } from 'react';
import type { AppIconName } from '@/components/icons';
import { AppIcon } from '@/components/icons';

export const TOAST_VIEWPORT_ID = 'giftmatch-toast-viewport';

export type ToastVariant = 'success' | 'error' | 'warning' | 'info' | 'reminder' | 'reward';

export type ToastProps = {
  isOpen: boolean;
  variant?: ToastVariant;
  title?: string;
  message: React.ReactNode;
  actionLabel?: string;
  onActionClick?: () => void;
  onClose?: () => void;
  /** Thời gian tự ẩn (ms). `null` hoặc `0` để không tự ẩn. */
  autoHideMs?: number | null;
  className?: string;
};

type ToastOptions = {
  title?: string;
  message?: React.ReactNode;
  variant?: ToastVariant;
  actionLabel?: string;
  onActionClick?: () => void;
  autoHideMs?: number | null;
};

type ToastEntry = {
  id: string;
  variant: ToastVariant;
  title?: string;
  message?: React.ReactNode;
  actionLabel?: string;
  durationMs: number | null;
  isImperative: boolean;
  isLeaving: boolean;
  className?: string;
  onAction?: () => void;
  onClose?: () => void;
};

const DEFAULT_AUTO_HIDE_MS = 4500;
const ERROR_AUTO_HIDE_MS = 6500;
const LEAVE_ANIMATION_MS = 200;
const MAX_IMPERATIVE_TOASTS = 3;

const variantStyles: Record<
  ToastVariant,
  { icon: AppIconName; iconBox: string; action: string; bar: string }
> = {
  success: {
    icon: 'check',
    iconBox: 'bg-[#E7F8EE] text-[#16A34A]',
    action: 'text-[#15803D]',
    bar: 'bg-[#22C55E]',
  },
  error: {
    icon: 'x',
    iconBox: 'bg-[#FDE8E6] text-[#B42318]',
    action: 'text-[#B42318]',
    bar: 'bg-[#E5483B]',
  },
  warning: {
    icon: 'alert',
    iconBox: 'bg-[#FDF1D3] text-[#8A5A00]',
    action: 'text-[#8A5A00]',
    bar: 'bg-[#F2B33D]',
  },
  info: {
    icon: 'info',
    iconBox: 'bg-[#ECECFF] text-[#4047B8]',
    action: 'text-[#4047B8]',
    bar: 'bg-[#6B74E6]',
  },
  reminder: {
    icon: 'bell',
    iconBox: 'bg-[#FDE8E1] text-[#D95D4C]',
    action: 'text-[#D95D4C]',
    bar: 'bg-[#EF6B5B]',
  },
  reward: {
    icon: 'coin',
    iconBox: 'bg-[#F2B33D] text-[#3A2800]',
    action: 'text-[#8A5A00]',
    bar: 'bg-[#F2B33D]',
  },
};

/* ---------- Store ---------- */

let entries: ToastEntry[] = [];
let activeViewportCount = 0;
let nextImperativeId = 1;
const listeners = new Set<() => void>();
const EMPTY_ENTRIES: ToastEntry[] = [];

const emitChange = () => {
  for (const listener of listeners) {
    listener();
  }
};

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

const getEntries = () => entries;
const getServerEntries = () => EMPTY_ENTRIES;
const getHasViewport = () => activeViewportCount > 0;
const getServerHasViewport = () => false;

const upsertEntry = (entry: ToastEntry) => {
  const exists = entries.some((item) => item.id === entry.id);
  entries = exists
    ? entries.map((item) => (item.id === entry.id ? entry : item))
    : [...entries, entry];
  emitChange();
};

const removeEntry = (id: string) => {
  if (!entries.some((item) => item.id === id)) {
    return;
  }
  entries = entries.filter((item) => item.id !== id);
  emitChange();
};

/**
 * Đóng một toast đã mở bằng `toast(...)`, có hiệu ứng thoát.
 *
 * @param id - Mã toast do `toast(...)` trả về.
 */
const dismissToast = (id: string) => {
  if (!entries.some((item) => item.id === id && !item.isLeaving)) {
    return;
  }
  entries = entries.map((item) => (item.id === id ? { ...item, isLeaving: true } : item));
  emitChange();
  window.setTimeout(() => {
    removeEntry(id);
  }, LEAVE_ANIMATION_MS);
};

/**
 * Tính thời gian tự ẩn của toast.
 *
 * @param autoHideMs - Giá trị truyền vào (`null` hoặc `0` để không tự ẩn).
 * @param variant - Loại toast.
 * @returns Số ms, hoặc `null` khi không tự ẩn.
 */
const resolveDuration = (autoHideMs: number | null | undefined, variant: ToastVariant) => {
  if (autoHideMs === null || autoHideMs === 0) {
    return null;
  }
  if (typeof autoHideMs === 'number' && autoHideMs > 0) {
    return autoHideMs;
  }
  return variant === 'error' ? ERROR_AUTO_HIDE_MS : DEFAULT_AUTO_HIDE_MS;
};

/**
 * Hiển thị một toast mới, giữ tối đa 3 toast cùng lúc.
 *
 * @param options - Nội dung và cấu hình toast.
 * @returns Mã toast, dùng cho `toast.dismiss(id)`.
 */
const showToast = (options: ToastOptions) => {
  const id = `toast-${nextImperativeId}`;
  nextImperativeId += 1;
  const variant = options.variant ?? 'info';

  const visible = entries.filter((item) => item.isImperative && !item.isLeaving);
  for (const item of visible.slice(0, Math.max(0, visible.length - MAX_IMPERATIVE_TOASTS + 1))) {
    dismissToast(item.id);
  }

  upsertEntry({
    id,
    variant,
    title: options.title,
    message: options.message,
    actionLabel: options.actionLabel,
    durationMs: resolveDuration(options.autoHideMs, variant),
    isImperative: true,
    isLeaving: false,
    onAction: options.onActionClick,
    onClose: () => {
      dismissToast(id);
    },
  });
  return id;
};

type QuickToast = (title: string, options?: Omit<ToastOptions, 'title' | 'variant'>) => string;

const createQuickToast =
  (variant: ToastVariant): QuickToast =>
  (title, options) =>
    showToast({ ...options, title, variant });

/**
 * API gọi toast trực tiếp, không cần quản lý state.
 *
 * @example toast.success('Đã lưu', { message: 'Cập nhật thành công.' })
 */
export const toast = Object.assign(showToast, {
  success: createQuickToast('success'),
  error: createQuickToast('error'),
  warning: createQuickToast('warning'),
  info: createQuickToast('info'),
  reminder: createQuickToast('reminder'),
  reward: createQuickToast('reward'),
  dismiss: dismissToast,
});

/* ---------- UI ---------- */

/**
 * Một thẻ toast có tự ẩn, tạm dừng khi hover/focus và thanh đếm ngược.
 *
 * @param props - Dữ liệu toast.
 * @returns Thẻ toast.
 */
const ToastCard = (props: { entry: ToastEntry }) => {
  const style = variantStyles[props.entry.variant];
  const outputRef = useRef<HTMLOutputElement | null>(null);
  const onCloseRef = useRef(props.entry.onClose);
  const durationRef = useRef(props.entry.durationMs);

  useEffect(() => {
    onCloseRef.current = props.entry.onClose;
  });

  useEffect(() => {
    const node = outputRef.current;
    let timer: number | null = null;
    let startedAt = 0;
    let remaining = durationRef.current;

    const startTimer = () => {
      if (timer !== null || remaining === null || !onCloseRef.current) {
        return;
      }
      startedAt = Date.now();
      timer = window.setTimeout(() => {
        timer = null;
        onCloseRef.current?.();
      }, remaining);
    };

    const pauseTimer = () => {
      if (timer === null || remaining === null) {
        return;
      }
      window.clearTimeout(timer);
      timer = null;
      remaining -= Date.now() - startedAt;
    };

    node?.addEventListener('mouseenter', pauseTimer);
    node?.addEventListener('mouseleave', startTimer);
    node?.addEventListener('focusin', pauseTimer);
    node?.addEventListener('focusout', startTimer);
    startTimer();

    return () => {
      node?.removeEventListener('mouseenter', pauseTimer);
      node?.removeEventListener('mouseleave', startTimer);
      node?.removeEventListener('focusin', pauseTimer);
      node?.removeEventListener('focusout', startTimer);
      if (timer !== null) {
        window.clearTimeout(timer);
      }
    };
  }, []);

  const animationClass = props.entry.isLeaving
    ? 'animate-gm-toast-out-down sm:animate-gm-toast-out motion-reduce:opacity-0'
    : 'animate-gm-toast-in-up sm:animate-gm-toast-in';
  const showProgress = props.entry.durationMs !== null && Boolean(props.entry.onClose);

  return (
    <output
      ref={outputRef}
      aria-live={props.entry.variant === 'error' ? 'assertive' : 'polite'}
      className={`group pointer-events-auto relative flex items-start gap-3 overflow-hidden rounded-2xl border border-[#E7E2D6] bg-white py-3.5 pr-3 pb-4.5 pl-3.5 shadow-[0_10px_30px_-8px_rgba(31,42,40,0.18),0_2px_6px_rgba(31,42,40,0.06)] motion-reduce:animate-none ${animationClass} ${props.entry.className ?? ''}`}
    >
      <div
        className={`flex h-9 w-9 shrink-0 animate-gm-toast-pop items-center justify-center rounded-xl motion-reduce:animate-none ${style.iconBox}`}
      >
        <AppIcon name={style.icon} size={20} strokeWidth={2.25} />
      </div>

      <div className="min-w-0 flex-1">
        {props.entry.title && (
          <p className="text-sm leading-5 font-bold text-[#1F2A28]">{props.entry.title}</p>
        )}
        {props.entry.message && (
          <div className="mt-0.5 text-[13px] leading-[18px] text-[#55625F]">
            {props.entry.message}
          </div>
        )}
        {props.entry.onAction && (
          <button
            type="button"
            onClick={() => {
              props.entry.onAction?.();
              if (props.entry.isImperative) {
                dismissToast(props.entry.id);
              }
            }}
            className={`mt-2 cursor-pointer py-0.5 text-[13px] font-bold underline underline-offset-3 focus-visible:rounded-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16A34A] ${style.action}`}
          >
            {props.entry.actionLabel ?? (props.entry.variant === 'error' ? 'Thử lại' : 'Xem')}
          </button>
        )}
      </div>

      {props.entry.onClose && (
        <button
          type="button"
          onClick={() => {
            props.entry.onClose?.();
          }}
          aria-label="Đóng thông báo"
          className="flex h-7 w-7 shrink-0 cursor-pointer items-center justify-center rounded-lg text-[#55625F] hover:bg-[#F3EFE6] hover:text-[#1F2A28] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#16A34A]"
        >
          <AppIcon name="x" size={16} strokeWidth={2.25} />
        </button>
      )}

      {showProgress && (
        <span
          aria-hidden="true"
          style={{ animationDuration: `${props.entry.durationMs}ms` }}
          className={`absolute inset-x-0 bottom-0 h-1 origin-left animate-gm-toast-bar group-focus-within:[animation-play-state:paused] group-hover:[animation-play-state:paused] motion-reduce:hidden ${style.bar}`}
        />
      )}
    </output>
  );
};

/**
 * Vùng hiển thị toast: góc trên phải trên desktop, phía dưới trên mobile.
 *
 * @returns Container chứa các toast, đặt một lần ở `RootLayout`.
 */
export const ToastViewport = () => {
  const list = useSyncExternalStore(subscribe, getEntries, getServerEntries);

  useEffect(() => {
    activeViewportCount += 1;
    emitChange();
    return () => {
      activeViewportCount = Math.max(0, activeViewportCount - 1);
      emitChange();
    };
  }, []);

  return (
    <div
      id={TOAST_VIEWPORT_ID}
      className="pointer-events-none fixed inset-x-4 bottom-4 z-[99999] flex flex-col-reverse gap-2.5 sm:inset-x-auto sm:top-20 sm:right-5 sm:bottom-auto sm:w-95 sm:flex-col"
    >
      {list.map((entry) => (
        <ToastCard key={entry.id} entry={entry} />
      ))}
    </div>
  );
};

/**
 * Tạo dữ liệu toast cho component `<Toast>` khai báo.
 *
 * @param args - Thuộc tính toast và hàm lấy callback mới nhất.
 * @returns Dữ liệu toast để lưu vào store.
 */
const createDeclarativeEntry = (args: {
  id: string;
  variant: ToastVariant;
  title?: string;
  message: React.ReactNode;
  actionLabel?: string;
  autoHideMs?: number | null;
  className?: string;
  getActionClick?: () => (() => void) | undefined;
  getOnClose?: () => (() => void) | undefined;
}): ToastEntry => ({
  id: args.id,
  variant: args.variant,
  title: args.title,
  message: args.message,
  actionLabel: args.actionLabel,
  durationMs: resolveDuration(args.autoHideMs, args.variant),
  isImperative: false,
  isLeaving: false,
  className: args.className,
  onAction: args.getActionClick
    ? () => {
        args.getActionClick?.()?.();
      }
    : undefined,
  onClose: args.getOnClose
    ? () => {
        args.getOnClose?.()?.();
      }
    : undefined,
});

/**
 * Đăng ký toast khai báo vào `ToastViewport`, hoặc tự hiển thị khi chưa có viewport.
 *
 * @param props - Cấu hình toast đang mở.
 * @returns Toast độc lập khi không có viewport, ngược lại `null`.
 */
const OpenToastItem = (props: Omit<ToastProps, 'isOpen'>) => {
  const toastId = useId();
  const hasViewport = useSyncExternalStore(subscribe, getHasViewport, getServerHasViewport);
  const actionClickRef = useRef(props.onActionClick);
  const onCloseRef = useRef(props.onClose);

  const variant = props.variant ?? 'success';
  const hasActionClick = typeof props.onActionClick === 'function';
  const hasOnClose = typeof props.onClose === 'function';

  useEffect(() => {
    actionClickRef.current = props.onActionClick;
    onCloseRef.current = props.onClose;
  });

  useEffect(() => {
    if (!hasViewport) {
      removeEntry(toastId);
      return;
    }
    upsertEntry(
      createDeclarativeEntry({
        id: toastId,
        variant,
        title: props.title,
        message: props.message,
        actionLabel: props.actionLabel,
        autoHideMs: props.autoHideMs,
        className: props.className,
        getActionClick: hasActionClick ? () => actionClickRef.current : undefined,
        getOnClose: hasOnClose ? () => onCloseRef.current : undefined,
      }),
    );
  }, [
    hasViewport,
    toastId,
    variant,
    props.title,
    props.message,
    props.actionLabel,
    hasActionClick,
    hasOnClose,
    props.autoHideMs,
    props.className,
  ]);

  useEffect(
    () => () => {
      removeEntry(toastId);
    },
    [toastId],
  );

  if (hasViewport) {
    return null;
  }

  return (
    <div className="fixed inset-x-4 bottom-4 z-[99999] sm:inset-x-auto sm:top-20 sm:right-5 sm:bottom-auto sm:w-95">
      <ToastCard
        entry={createDeclarativeEntry({
          id: toastId,
          variant,
          title: props.title,
          message: props.message,
          actionLabel: props.actionLabel,
          autoHideMs: props.autoHideMs,
          className: props.className,
          getActionClick: hasActionClick ? () => props.onActionClick : undefined,
          getOnClose: hasOnClose ? () => props.onClose : undefined,
        })}
      />
    </div>
  );
};

/**
 * Toast khai báo: hiển thị khi `isOpen` là `true`, tự ẩn bằng cách gọi `onClose`.
 *
 * @param props - Cấu hình toast.
 * @returns Toast hoặc `null` khi đóng.
 */
export const Toast = (props: ToastProps) => {
  if (!props.isOpen) {
    return null;
  }

  return (
    <OpenToastItem
      variant={props.variant}
      title={props.title}
      message={props.message}
      actionLabel={props.actionLabel}
      onActionClick={props.onActionClick}
      onClose={props.onClose}
      autoHideMs={props.autoHideMs}
      className={props.className}
    />
  );
};
