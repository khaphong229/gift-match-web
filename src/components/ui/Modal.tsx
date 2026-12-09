'use client';

import type * as React from 'react';
import { useEffect, useId } from 'react';
import { ArrowLeftIcon, CloseIcon } from '@/components/icons';

export type ModalSize = 'sm' | 'md' | 'lg' | 'xl' | 'fullscreen' | 'media';
export type ModalSurfaceVariant = 'light' | 'navy';

export type ModalProps = {
  isOpen: boolean;
  onClose: () => void;
  onBack?: () => void;
  backLabel?: string;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  headerExtra?: React.ReactNode;
  subHeader?: React.ReactNode;
  footer?: React.ReactNode;
  size?: ModalSize;
  surface?: ModalSurfaceVariant;
  alignTop?: boolean;
  closeOnBackdrop?: boolean;
  zIndexClass?: string;
  children: React.ReactNode;
};

const sizeClasses: Record<ModalSize, string> = {
  sm: 'max-h-[calc(100dvh-2rem)] w-full max-w-md rounded-3xl',
  md: 'max-h-[calc(100dvh-2rem)] w-full max-w-xl rounded-3xl',
  lg: 'max-h-[calc(100dvh-2rem)] w-full max-w-3xl rounded-3xl',
  xl: 'max-h-[calc(100dvh-2rem)] w-full max-w-5xl rounded-3xl',
  fullscreen: 'h-[100dvh] w-screen max-w-none rounded-none',
  media:
    'h-[100dvh] w-full max-w-none rounded-none sm:aspect-9/16 sm:h-[min(92dvh,860px)] sm:w-auto sm:rounded-gm-card-lg',
};

const getPanelSurfaceClasses = (surface: ModalSurfaceVariant, isFullscreen: boolean): string => {
  if (surface === 'navy') {
    const borderClass = isFullscreen ? 'border-0' : 'border border-[#ECE6DA]/20';
    return `${borderClass} bg-[#23272D] text-white shadow-[0_40px_100px_rgba(0,0,0,0.45)]`;
  }

  const borderClass = isFullscreen ? 'border-0' : 'border border-[#ECE6DA]';
  return `${borderClass} bg-white text-[#23272D] shadow-[0_24px_64px_rgba(28,31,38,0.18)]`;
};

const getActionIconButtonClasses = (isNavy: boolean): string =>
  isNavy
    ? 'border border-white/15 bg-white/10 text-white hover:bg-white/20'
    : 'border border-[#ECE6DA] bg-[#FCF9F2] text-[#23272D] hover:bg-[#F3EFE6]';

const useModalLockAndEscape = (onClose: () => void) => {
  useEffect(() => {
    const { body } = document;
    const previousOverflow = body.style.overflow;
    const previousPaddingRight = body.style.paddingRight;
    // Bù độ rộng thanh cuộn bị ẩn để nội dung trang không bị xô lệch khi mở modal.
    const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth;
    body.style.overflow = 'hidden';
    if (scrollbarWidth > 0) {
      body.style.paddingRight = `${scrollbarWidth}px`;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    return () => {
      body.style.overflow = previousOverflow;
      body.style.paddingRight = previousPaddingRight;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);
};

type ModalHeaderProps = {
  titleId: string;
  subtitleId: string;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  headerExtra?: React.ReactNode;
  onBack?: () => void;
  backLabel?: string;
  defaultBackAriaLabel: string;
  closeAriaLabel: string;
  onClose: () => void;
  isNavy: boolean;
  hasSubHeader: boolean;
};

const getModalHeaderDividerClass = (isNavy: boolean, hasSubHeader: boolean): string => {
  if (hasSubHeader) {
    return 'pt-4 pb-2.5';
  }
  return isNavy ? 'border-b border-white/10 py-4' : 'border-b border-[#ECE6DA] py-4';
};

const ModalHeader = (props: ModalHeaderProps) => {
  const hasTitle = props.title !== undefined && props.title !== null;
  const hasSubtitle = props.subtitle !== undefined && props.subtitle !== null;
  const hasHeaderContent =
    Boolean(props.onBack) || hasTitle || hasSubtitle || Boolean(props.headerExtra);
  const iconButtonClasses = getActionIconButtonClasses(props.isNavy);

  if (!hasHeaderContent) {
    return (
      <button
        type="button"
        onClick={props.onClose}
        aria-label={props.closeAriaLabel}
        className={`absolute top-4 right-4 z-20 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full transition-colors ${iconButtonClasses}`}
      >
        <CloseIcon size={18} />
      </button>
    );
  }

  return (
    <div
      className={`flex shrink-0 items-start justify-between gap-3 px-5 sm:px-6 ${getModalHeaderDividerClass(
        props.isNavy,
        props.hasSubHeader,
      )}`}
    >
      <div className="flex min-w-0 flex-1 items-start gap-3">
        {props.onBack && (
          <button
            type="button"
            onClick={props.onBack}
            aria-label={props.backLabel ?? props.defaultBackAriaLabel}
            className={`inline-flex h-9 shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-3 text-xs font-semibold transition-colors ${iconButtonClasses}`}
          >
            <ArrowLeftIcon size={16} />
            {props.backLabel && <span>{props.backLabel}</span>}
          </button>
        )}

        {(hasTitle || hasSubtitle) && (
          <div className="min-w-0 flex-1">
            {hasTitle && (
              <h2 id={props.titleId} className="text-lg font-extrabold tracking-tight sm:text-xl">
                {props.title}
              </h2>
            )}
            {hasSubtitle && (
              <p
                id={props.subtitleId}
                className={`mt-0.5 text-sm ${props.isNavy ? 'text-white/75' : 'text-[#7D828A]'}`}
              >
                {props.subtitle}
              </p>
            )}
          </div>
        )}
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {props.headerExtra}
        <button
          type="button"
          onClick={props.onClose}
          aria-label={props.closeAriaLabel}
          className={`inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full transition-colors ${iconButtonClasses}`}
        >
          <CloseIcon size={18} />
        </button>
      </div>
    </div>
  );
};

const resolveModalOverlayLayout = (props: ModalProps) => {
  const size = props.size ?? 'md';
  const surface = props.surface ?? 'light';
  const isFullscreen = size === 'fullscreen';
  const isMedia = size === 'media';
  const isNavy = surface === 'navy';
  const hasSubHeader = props.subHeader !== undefined && props.subHeader !== null;
  const hasFooter = props.footer !== undefined && props.footer !== null;
  const useTopAlignment = Boolean(props.alignTop) && !isFullscreen && !isMedia;

  return {
    size,
    surface,
    isFullscreen,
    isNavy,
    hasTitle: props.title !== undefined && props.title !== null,
    hasSubtitle: props.subtitle !== undefined && props.subtitle !== null,
    hasSubHeader,
    hasFooter,
    closeOnBackdrop: props.closeOnBackdrop ?? true,
    wrapperClass: `fixed inset-0 flex justify-center ${
      useTopAlignment ? 'items-center sm:items-start sm:pt-[6vh]' : 'items-center'
    } ${props.zIndexClass ?? 'z-50'} ${isFullscreen || isMedia ? 'p-0 sm:p-4' : 'p-4 sm:p-6'}`,
    // `overflow-clip` (không phải `hidden`): khung dialog không bị cuộn khi focus/scrollIntoView
    // vào dropdown hay input nằm sát mép dưới, tránh đẩy cả modal lên thành vùng trắng.
    dialogClass: `relative z-10 m-0 flex animate-gm-modal-in flex-col overflow-clip p-0 motion-reduce:animate-none ${sizeClasses[size]} ${
      useTopAlignment ? 'sm:max-h-[calc(100dvh-10vh)]' : ''
    } ${getPanelSurfaceClasses(surface, isFullscreen)}`,
    subHeaderClass: `shrink-0 px-5 sm:px-6 ${
      isNavy ? 'border-b border-white/10 bg-[#23272D]' : 'border-b border-[#ECE6DA] bg-white'
    }`,
    bodyClass: isMedia
      ? 'relative min-h-0 flex-1 overflow-hidden'
      : 'min-h-0 flex-1 overflow-y-auto px-5 py-5 sm:px-6',
    footerClass: `shrink-0 px-5 py-4 sm:px-6 ${
      isNavy ? 'border-t border-white/10 bg-[#23272D]' : 'border-t border-[#ECE6DA] bg-[#FCF9F2]'
    }`,
  };
};

const OpenModalOverlay = (props: ModalProps) => {
  const titleId = useId();
  const subtitleId = useId();

  useModalLockAndEscape(props.onClose);

  const layout = resolveModalOverlayLayout(props);
  const closeLabel = 'Đóng';

  return (
    <div className={layout.wrapperClass}>
      {layout.closeOnBackdrop ? (
        <button
          type="button"
          tabIndex={-1}
          aria-label={closeLabel}
          onClick={props.onClose}
          className="fixed inset-0 animate-gm-fade-in cursor-pointer bg-[#23272D]/55 backdrop-blur-xs motion-reduce:animate-none"
        />
      ) : (
        <div
          aria-hidden="true"
          className="fixed inset-0 animate-gm-fade-in bg-[#23272D]/55 backdrop-blur-xs motion-reduce:animate-none"
        />
      )}

      <dialog
        open
        aria-modal="true"
        aria-labelledby={layout.hasTitle ? titleId : undefined}
        aria-describedby={layout.hasSubtitle ? subtitleId : undefined}
        className={layout.dialogClass}
      >
        <ModalHeader
          titleId={titleId}
          subtitleId={subtitleId}
          title={props.title}
          subtitle={props.subtitle}
          headerExtra={props.headerExtra}
          onBack={props.onBack}
          backLabel={props.backLabel}
          defaultBackAriaLabel="Quay lại"
          closeAriaLabel={closeLabel}
          onClose={props.onClose}
          isNavy={layout.isNavy}
          hasSubHeader={layout.hasSubHeader}
        />

        {layout.hasSubHeader && <div className={layout.subHeaderClass}>{props.subHeader}</div>}

        <div className={layout.bodyClass}>{props.children}</div>

        {layout.hasFooter && <div className={layout.footerClass}>{props.footer}</div>}
      </dialog>
    </div>
  );
};

/**
 * Renders an accessible multi-step modal dialog supporting size and surface variants.
 *
 * @param props - Configuration controlling visibility, header actions, surface style, and content.
 * @returns Dialog overlay element when open, or null when closed.
 */
export const Modal = (props: ModalProps) => {
  if (!props.isOpen) {
    return null;
  }

  return (
    <OpenModalOverlay
      isOpen={props.isOpen}
      onClose={props.onClose}
      onBack={props.onBack}
      backLabel={props.backLabel}
      title={props.title}
      subtitle={props.subtitle}
      headerExtra={props.headerExtra}
      subHeader={props.subHeader}
      footer={props.footer}
      size={props.size}
      surface={props.surface}
      alignTop={props.alignTop}
      closeOnBackdrop={props.closeOnBackdrop}
      zIndexClass={props.zIndexClass}
    >
      {props.children}
    </OpenModalOverlay>
  );
};
