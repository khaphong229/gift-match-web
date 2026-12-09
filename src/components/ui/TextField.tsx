import type * as React from 'react';

const applyInputRef = (
  targetRef: React.Ref<HTMLInputElement> | undefined,
  node: HTMLInputElement | null,
) => {
  if (typeof targetRef === 'function') {
    targetRef(node);
  } else if (targetRef) {
    targetRef.current = node;
  }
};

/**
 * Ô nhập một dòng có nhãn, dòng gợi ý và dòng lỗi (Figma: `Input`).
 *
 * @param props - Mã input, nhãn, giá trị, gợi ý, lỗi và các thuộc tính của `input`.
 * @returns Trường nhập liệu.
 */
export const TextField = (props: {
  id: string;
  label: string;
  hideLabel?: boolean;
  shape?: 'pill' | 'rounded';
  inputRef?: React.Ref<HTMLInputElement>;
  name?: string;
  type?: 'text' | 'email' | 'password' | 'tel' | 'url' | 'number' | 'search';
  inputMode?: React.HTMLAttributes<HTMLInputElement>['inputMode'];
  maxLength?: number;
  readOnly?: boolean;
  value?: string;
  defaultValue?: string;
  placeholder?: string;
  autoComplete?: string;
  required?: boolean;
  disabled?: boolean;
  helperText?: string;
  error?: string;
  leftIcon?: React.ReactNode;
  rightSlot?: React.ReactNode;
  inputClassName?: string;
  className?: string;
  onChange?: React.ChangeEventHandler<HTMLInputElement>;
  onBlur?: React.FocusEventHandler<HTMLInputElement>;
}) => {
  const isRounded = props.shape === 'rounded';
  const message = props.error ?? props.helperText;
  const messageId = `${props.id}-message`;
  const idleBorderClass = isRounded
    ? 'border-gm-outline focus-within:border-gm-primary focus-within:ring-gm-primary/15'
    : 'border-[#C9C5BD] focus-within:border-gm-primary focus-within:ring-gm-primary/15';
  const fieldClasses = props.error
    ? 'border-gm-error focus-within:ring-gm-error/15'
    : idleBorderClass;
  const visibleLabelClass = isRounded
    ? 'text-xs font-semibold text-gm-ink'
    : 'text-[13px] font-medium text-gm-ink';
  const wrapperShapeClass = isRounded
    ? 'h-[46px] rounded-xl border px-3.5'
    : 'h-12 rounded-full border-[1.5px] px-4.5';
  const inputTextSizeClass = isRounded ? 'text-base md:text-sm' : 'text-base md:text-[15px]';

  const assignInputRef = (node: HTMLInputElement | null) => {
    applyInputRef(props.inputRef, node);
  };

  return (
    <div className={`flex flex-col gap-1.5 ${props.className ?? ''}`}>
      <label htmlFor={props.id} className={props.hideLabel ? 'sr-only' : visibleLabelClass}>
        {props.label}
        {props.required && <span className="ml-0.5 text-gm-error">*</span>}
      </label>
      <div
        className={`flex items-center gap-2.5 transition-all focus-within:ring-3 ${wrapperShapeClass} ${fieldClasses} ${
          props.disabled ? 'cursor-not-allowed bg-gm-disabled' : 'bg-white'
        }`}
      >
        {props.leftIcon && (
          <span className="inline-flex shrink-0 text-gm-ink-muted">{props.leftIcon}</span>
        )}
        <input
          ref={props.inputRef ? assignInputRef : undefined}
          id={props.id}
          name={props.name}
          type={props.type ?? 'text'}
          inputMode={props.inputMode}
          maxLength={props.maxLength}
          readOnly={props.readOnly}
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
          className={`h-full min-w-0 flex-1 bg-transparent text-gm-ink outline-none placeholder:text-gm-ink-muted disabled:cursor-not-allowed disabled:text-gm-disabled-ink ${inputTextSizeClass} ${props.inputClassName ?? ''}`}
        />
        {props.rightSlot && (
          <div className="inline-flex shrink-0 items-center">{props.rightSlot}</div>
        )}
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
