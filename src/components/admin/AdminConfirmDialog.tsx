'use client';

import type * as React from 'react';
import type { AppIconName } from '@/components/icons';
import { AppIcon } from '@/components/icons';
import { Button, Modal } from '@/components/ui';

/**
 * Hộp thoại xác nhận dùng chung cho thao tác xoá hoặc thao tác cần cân nhắc.
 * Không đóng được khi đang gửi yêu cầu.
 *
 * @param props - Tiêu đề, mô tả, nhãn nút, tông màu, biểu tượng, trạng thái gửi và các hàm xử lý.
 * @returns Hộp thoại xác nhận dựa trên `Modal`.
 */
export const AdminConfirmDialog = (props: {
  isOpen: boolean;
  title: string;
  subtitle?: string;
  description?: React.ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  size?: 'sm' | 'md';
  tone?: 'danger' | 'default';
  icon?: AppIconName;
  isSubmitting?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  children?: React.ReactNode;
}) => {
  const isDanger = (props.tone ?? 'danger') === 'danger';

  const handleCancel = () => {
    if (!props.isSubmitting) {
      props.onCancel();
    }
  };

  return (
    <Modal
      isOpen={props.isOpen}
      onClose={handleCancel}
      closeOnBackdrop={!props.isSubmitting}
      size={props.size ?? 'sm'}
      title={props.title}
      subtitle={props.subtitle}
      footer={
        <div className="flex items-center justify-end gap-2.5">
          <Button
            variant="secondary"
            size="sm"
            disabled={props.isSubmitting}
            onClick={handleCancel}
          >
            {props.cancelLabel ?? 'Huỷ'}
          </Button>
          <Button
            variant={isDanger ? 'danger' : 'primary'}
            size="sm"
            isLoading={props.isSubmitting}
            onClick={props.onConfirm}
          >
            {props.confirmLabel}
          </Button>
        </div>
      }
    >
      <div className="flex items-start gap-3.5">
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
            isDanger ? 'bg-[#FEECEC] text-gm-error' : 'bg-gm-primary-soft text-gm-primary-ink'
          }`}
        >
          <AppIcon name={props.icon ?? (isDanger ? 'trash' : 'info')} size={20} />
        </div>
        <div className="flex min-w-0 flex-1 flex-col gap-3">
          {props.description && (
            <div className="text-sm leading-relaxed text-gm-ink-secondary">{props.description}</div>
          )}
          {props.children}
        </div>
      </div>
    </Modal>
  );
};
