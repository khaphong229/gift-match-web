'use client';

/**
 * Ô nhập mật khẩu dựa trên `TextField`, có nút bật/tắt hiển thị mật khẩu.
 */

import { useState } from 'react';
import { AppIcon } from '@/components/icons';
import { TextField } from '@/components/ui';

/**
 * Ô mật khẩu khung chữ nhật có nhãn phía trên và nút ẩn/hiện ở bên phải.
 *
 * @param props - Định danh, nhãn, giá trị, gợi ý, lỗi và hàm đổi giá trị.
 * @returns Ô nhập mật khẩu.
 */
export const AuthPasswordField = (props: {
  id: string;
  name: string;
  label: string;
  hideLabel?: boolean;
  value: string;
  placeholder: string;
  autoComplete: string;
  error?: string;
  helperText?: string;
  onChange: (value: string) => void;
}) => {
  const [isVisible, setIsVisible] = useState(false);

  return (
    <TextField
      id={props.id}
      name={props.name}
      label={props.label}
      hideLabel={props.hideLabel}
      shape="rounded"
      type={isVisible ? 'text' : 'password'}
      value={props.value}
      placeholder={props.placeholder}
      autoComplete={props.autoComplete}
      error={props.error}
      helperText={props.helperText}
      rightSlot={
        <button
          type="button"
          onClick={() => {
            setIsVisible(!isVisible);
          }}
          aria-label={isVisible ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
          className="-mr-1.5 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-lg text-gm-ink-muted transition-colors hover:bg-gm-canvas hover:text-gm-ink"
        >
          <AppIcon name={isVisible ? 'eye-off' : 'eye'} size={18} />
        </button>
      }
      onChange={(event) => {
        props.onChange(event.target.value);
      }}
    />
  );
};
