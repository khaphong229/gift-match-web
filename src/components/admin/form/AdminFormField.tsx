import type * as React from 'react';
import { ADMIN_LABEL_CLASS } from './adminFormClasses';

/**
 * Khung một trường nhập: nhãn, ô nhập, lỗi hoặc gợi ý.
 *
 * @param props - Mã input, nhãn, bắt buộc, lỗi, gợi ý và ô nhập.
 * @returns Khối trường nhập.
 */
export const AdminFormField = (props: {
  id: string;
  label: string;
  required?: boolean;
  error?: string;
  hint?: string;
  className?: string;
  children: React.ReactNode;
}) => (
  <div className={props.className}>
    <label htmlFor={props.id} className={ADMIN_LABEL_CLASS}>
      {props.label}
      {props.required && <span className="ml-0.5 text-gm-error">*</span>}
    </label>
    {props.children}
    {props.error && <p className="mt-1.5 text-xs font-medium text-gm-error">{props.error}</p>}
    {!props.error && props.hint && <p className="mt-1.5 text-xs text-gm-ink-muted">{props.hint}</p>}
  </div>
);
