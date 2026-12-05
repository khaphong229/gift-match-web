import type * as React from 'react';

/**
 * Ô nhập một dòng có nhãn, dòng gợi ý và dòng lỗi (Figma: `Input`).
 *
 * @param props - Mã input, nhãn, giá trị, gợi ý, lỗi và các thuộc tính của `input`.
 * @returns Trường nhập liệu.
 */
export const TextField = (props: {
  id: string;
  label: string;
  name?: string;
  type?: 'text' | 'email' | 'password' | 'tel' | 'url' | 'number' | 'search';
  value?: string;
  defaultValue?: string;
  placeholder?: string;
  autoComplete?: string;
  required?: boolean;
  disabled?: boolean;
  helperText?: string;
  error?: string;
  leftIcon?: React.ReactNode;
  className?: string;
  onChange?: React.ChangeEventHandler<HTMLInputElement>;
  onBlur?: React.FocusEventHandler<HTMLInputElement>;
}) => {
  const message = props.error ?? props.helperText;
  const messageId = `${props.id}-message`;
  const fieldClasses = props.error
    ? 'border-gm-error focus-within:ring-gm-error/15'
    : 'border-[#C9C5BD] focus-within:border-gm-primary focus-within:ring-gm-primary/15';

  return (
    <div className={`flex flex-col gap-1.5 ${props.className ?? ''}`}>
      <label htmlFor={props.id} className="text-[13px] font-medium text-gm-ink">
        {props.label}
        {props.required && <span className="ml-0.5 text-gm-error">*</span>}
      </label>
      <div
        className={`flex h-12 items-center gap-2.5 rounded-full border-[1.5px] px-4.5 transition-all focus-within:ring-3 ${fieldClasses} ${
          props.disabled ? 'cursor-not-allowed bg-gm-disabled' : 'bg-white'
        }`}
      >
        {props.leftIcon && (
          <span className="inline-flex shrink-0 text-gm-ink-muted">{props.leftIcon}</span>
        )}
        <input
          id={props.id}
          name={props.name}
          type={props.type ?? 'text'}
          value={props.value}
          defaultValue={props.defaultValue}
          placeholder={props.placeholder}
          autoComplete={props.autoComplete}
          disabled={props.disabled}
          aria-required={props.required}
          aria-invalid={Boolean(props.error)}
          aria-describedby={message ? messageId : undefined}
          onChange={props.onChange}
          onBlur={props.onBlur}
          className="h-full min-w-0 flex-1 bg-transparent text-[15px] text-gm-ink outline-none placeholder:text-gm-ink-muted disabled:cursor-not-allowed disabled:text-gm-disabled-ink"
        />
      </div>
      {message && (
        <p
          id={messageId}
          className={`text-[13px] font-medium ${props.error ? 'text-gm-error' : 'text-gm-ink-muted'}`}
        >
          {message}
        </p>
      )}
    </div>
  );
};
