/**
 * Component Toast & ToastViewport: Hệ thống thông báo nổi xếp chồng tự động ẩn chuẩn GiftMatch States Kit.
 */

'use client';

import type * as React from 'react';
import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react';
import { InlineAlert } from './InlineAlert';

export const TOAST_VIEWPORT_ID = 'giftmatch-toast-viewport';

export type ToastVariant = 'success' | 'error' | 'warning' | 'info' | 'reminder';

export type ToastProps = {
  isOpen: boolean;
  variant?: ToastVariant;
  title?: string;
  message: React.ReactNode;
  actionLabel?: string;
  onActionClick?: () => void;
  onClose?: () => void;
  autoHideMs?: number | null;
  className?: string;
};

type RegisteredToastEntry = {
  id: string;
  variant: ToastVariant;
  title?: string;
  message: React.ReactNode;
  actionLabel?: string;
  hasActionClick: boolean;
  hasOnClose: boolean;
  getActionClick: () => (() => void) | undefined;
  getOnClose: () => (() => void) | undefined;
  autoHideMs?: number | null;
  className?: string;
};

const DEFAULT_AUTO_HIDE_MS = 4500;
const ERROR_AUTO_HIDE_MS = 6500;

let activeViewportCount = 0;
let toastEntriesSnapshot: RegisteredToastEntry[] = [];
const toastStoreListeners = new Set<() => void>();

const emitToastStoreChange = () => {
  for (const listener of toastStoreListeners) {
    listener();
  }
};

const subscribeToastStore = (listener: () => void): (() => void) => {
  toastStoreListeners.add(listener);
  return () => {
    toastStoreListeners.delete(listener);
  };
};

const getToastEntriesSnapshot = (): RegisteredToastEntry[] => toastEntriesSnapshot;
const EMPTY_TOAST_ENTRIES: RegisteredToastEntry[] = [];
const getServerToastEntriesSnapshot = (): RegisteredToastEntry[] => EMPTY_TOAST_ENTRIES;

const getHasViewportSnapshot = (): boolean => activeViewportCount > 0;
const getServerHasViewportSnapshot = (): boolean => false;

const upsertToastEntry = (entry: RegisteredToastEntry) => {
  const existingIndex = toastEntriesSnapshot.findIndex((item) => item.id === entry.id);
  toastEntriesSnapshot =
    existingIndex === -1
      ? [...toastEntriesSnapshot, entry]
      : toastEntriesSnapshot.map((item, index) => (index === existingIndex ? entry : item));
  emitToastStoreChange();
};

const removeToastEntry = (id: string) => {
  if (!toastEntriesSnapshot.some((item) => item.id === id)) {
    return;
  }
  toastEntriesSnapshot = toastEntriesSnapshot.filter((item) => item.id !== id);
  emitToastStoreChange();
};

/**
 * Resolves the effective auto-dismiss timeout in milliseconds for a toast.
 *
 * @param autoHideMs - Caller-provided timeout override (`null` or `0` disables auto-dismiss).
 * @param variant - Active visual variant of the toast.
 * @returns Timeout in ms, or `null` when auto-dismiss is disabled.
 */
const resolveAutoHideDuration = (
  autoHideMs: number | null | undefined,
  variant: ToastVariant,
): number | null => {
  if (autoHideMs === null || autoHideMs === 0) {
    return null;
  }
  if (typeof autoHideMs === 'number' && autoHideMs > 0) {
    return autoHideMs;
  }
  return variant === 'error' ? ERROR_AUTO_HIDE_MS : DEFAULT_AUTO_HIDE_MS;
};

/**
 * Renders a single toast card with auto-dismiss timer and hover-to-pause behavior.
 *
 * @param props - Visual configuration, callbacks, and standalone positioning flag.
 * @returns Accessible `<output>` toast element.
 */
const ToastCardItem = (props: {
  variant: ToastVariant;
  title?: string;
  message: React.ReactNode;
  actionLabel?: string;
  hasActionClick: boolean;
  hasOnClose: boolean;
  getActionClick: () => (() => void) | undefined;
  getOnClose: () => (() => void) | undefined;
  autoHideMs?: number | null;
  className?: string;
  standalone: boolean;
}) => {
  const [isPaused, setIsPaused] = useState(false);
  const outputRef = useRef<HTMLOutputElement | null>(null);
  const getOnCloseRef = useRef(props.getOnClose);

  const durationMs = resolveAutoHideDuration(props.autoHideMs, props.variant);

  useEffect(() => {
    getOnCloseRef.current = props.getOnClose;
  });

  useEffect(() => {
    const node = outputRef.current;
    const handleEnter = () => {
      setIsPaused(true);
    };
    const handleLeave = () => {
      setIsPaused(false);
    };

    node?.addEventListener('mouseenter', handleEnter);
    node?.addEventListener('mouseleave', handleLeave);

    return () => {
      node?.removeEventListener('mouseenter', handleEnter);
      node?.removeEventListener('mouseleave', handleLeave);
    };
  }, []);

  useEffect(() => {
    const timer =
      durationMs === null || !props.hasOnClose || isPaused
        ? null
        : window.setTimeout(() => {
            getOnCloseRef.current()?.();
          }, durationMs);

    return () => {
      if (timer !== null) {
        window.clearTimeout(timer);
      }
    };
  }, [durationMs, props.hasOnClose, isPaused, props.variant, props.title, props.message]);

  const positioningClass = props.standalone
    ? 'fixed top-4 right-4 z-[99999] w-[calc(100%-2rem)] max-w-md sm:top-6 sm:right-6'
    : 'w-full';

  return (
    <output
      ref={outputRef}
      aria-live={props.variant === 'error' ? 'assertive' : 'polite'}
      className={`pointer-events-auto block animate-gm-toast-in ${positioningClass} ${
        props.className ?? ''
      }`}
    >
      <InlineAlert
        variant={props.variant}
        title={props.title}
        message={props.message}
        actionLabel={props.actionLabel}
        onActionClick={
          props.hasActionClick
            ? () => {
                props.getActionClick()?.();
              }
            : undefined
        }
        onClose={
          props.hasOnClose
            ? () => {
                props.getOnClose()?.();
              }
            : undefined
        }
        className="shadow-[0_12px_36px_rgba(28,31,38,0.2),0_2px_8px_rgba(28,31,38,0.08)] backdrop-blur-xs"
      />
    </output>
  );
};

/**
 * Renders the shared floating container that vertically stacks all active `Toast` notifications.
 *
 * @returns Fixed top-right toast stack viewport mounted once in `RootLayout`.
 */
export const ToastViewport = () => {
  const entries = useSyncExternalStore(
    subscribeToastStore,
    getToastEntriesSnapshot,
    getServerToastEntriesSnapshot,
  );

  useEffect(() => {
    activeViewportCount += 1;
    emitToastStoreChange();
    return () => {
      activeViewportCount = Math.max(0, activeViewportCount - 1);
      emitToastStoreChange();
    };
  }, []);

  return (
    <div
      id={TOAST_VIEWPORT_ID}
      className="pointer-events-none fixed top-4 right-4 z-[99999] flex w-[calc(100%-2rem)] max-w-md flex-col gap-2.5 sm:top-6 sm:right-6"
    >
      {entries.map((entry) => (
        <ToastCardItem
          key={entry.id}
          variant={entry.variant}
          title={entry.title}
          message={entry.message}
          actionLabel={entry.actionLabel}
          hasActionClick={entry.hasActionClick}
          hasOnClose={entry.hasOnClose}
          getActionClick={entry.getActionClick}
          getOnClose={entry.getOnClose}
          autoHideMs={entry.autoHideMs}
          className={entry.className}
          standalone={false}
        />
      ))}
    </div>
  );
};

/**
 * Registers an active toast in `ToastViewport` or renders standalone when no viewport is mounted.
 *
 * @param props - Active toast configuration while `isOpen` is `true`.
 * @returns Standalone toast card when no viewport is mounted, otherwise `null`.
 */
const OpenToastItem = (props: Omit<ToastProps, 'isOpen'>) => {
  const toastId = useId();
  const hasViewport = useSyncExternalStore(
    subscribeToastStore,
    getHasViewportSnapshot,
    getServerHasViewportSnapshot,
  );
  const actionClickRef = useRef(props.onActionClick);
  const onCloseRef = useRef(props.onClose);

  const variant: ToastVariant = props.variant ?? 'success';
  const hasActionClick = typeof props.onActionClick === 'function';
  const hasOnClose = typeof props.onClose === 'function';

  useEffect(() => {
    actionClickRef.current = props.onActionClick;
    onCloseRef.current = props.onClose;
  });

  useEffect(() => {
    if (!hasViewport) {
      removeToastEntry(toastId);
      return;
    }

    upsertToastEntry({
      id: toastId,
      variant,
      title: props.title,
      message: props.message,
      actionLabel: props.actionLabel,
      hasActionClick,
      hasOnClose,
      getActionClick: () => actionClickRef.current,
      getOnClose: () => onCloseRef.current,
      autoHideMs: props.autoHideMs,
      className: props.className,
    });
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
      removeToastEntry(toastId);
    },
    [toastId],
  );

  if (hasViewport) {
    return null;
  }

  return (
    <ToastCardItem
      variant={variant}
      title={props.title}
      message={props.message}
      actionLabel={props.actionLabel}
      hasActionClick={hasActionClick}
      hasOnClose={hasOnClose}
      getActionClick={() => actionClickRef.current}
      getOnClose={() => onCloseRef.current}
      autoHideMs={props.autoHideMs}
      className={props.className}
      standalone
    />
  );
};

/**
 * Hiển thị thông báo nổi Toast cố định góc trên phải, tự động xếp chồng và tự động ẩn.
 *
 * @param props - Thuộc tính cấu hình thông báo Toast.
 * @returns Component React hiển thị Toast nổi hoặc null khi đóng.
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
