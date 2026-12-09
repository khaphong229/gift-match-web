import { CheckIcon } from '@/components/icons';
import { ADMIN_LABEL_CLASS } from './adminFormClasses';

export type AdminOptionCard<T extends string | number> = {
  value: T;
  label: string;
  description?: string;
};

/**
 * Nhóm lựa chọn dạng thẻ (radio), hợp cho 2–4 lựa chọn như vai trò, trạng thái.
 *
 * @param props - Tên nhóm, nhãn, giá trị, lựa chọn, lỗi và hàm đổi giá trị.
 * @returns Nhóm radio dạng thẻ.
 */
export const AdminOptionCards = <T extends string | number>(props: {
  name: string;
  label: string;
  value: T;
  options: AdminOptionCard<T>[];
  required?: boolean;
  disabled?: boolean;
  error?: string;
  onChange: (value: T) => void;
}) => {
  const isDisabled = Boolean(props.disabled);

  return (
    <fieldset disabled={isDisabled}>
      <legend className={ADMIN_LABEL_CLASS}>
        {props.label}
        {props.required && <span className="ml-0.5 text-gm-error">*</span>}
      </legend>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {props.options.map((option) => {
          const isChecked = option.value === props.value;
          return (
            <label
              key={option.value}
              className={`flex items-start gap-2.5 rounded-xl border bg-gm-surface px-3.5 py-3 transition-all has-focus-visible:ring-4 has-focus-visible:ring-gm-primary/20 ${
                isDisabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer'
              } ${
                isChecked
                  ? 'border-gm-primary ring-1 ring-gm-primary'
                  : 'border-gm-outline hover:border-gm-ink-muted/40 hover:bg-gm-canvas'
              }`}
            >
              <input
                type="radio"
                name={props.name}
                value={option.value}
                checked={isChecked}
                disabled={isDisabled}
                onChange={() => {
                  if (!isDisabled) {
                    props.onChange(option.value);
                  }
                }}
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-[1.5px] transition-colors ${
                  isChecked
                    ? 'border-gm-primary bg-gm-primary text-white'
                    : 'border-gm-outline bg-gm-surface'
                }`}
              >
                {isChecked && <CheckIcon size={12} strokeWidth={3} />}
              </span>
              <span className="flex min-w-0 flex-col gap-0.5">
                <span className="text-sm font-semibold text-gm-ink">{option.label}</span>
                {option.description && (
                  <span className="text-xs text-gm-ink-muted">{option.description}</span>
                )}
              </span>
            </label>
          );
        })}
      </div>
      {props.error && <p className="mt-1.5 text-xs font-medium text-gm-error">{props.error}</p>}
    </fieldset>
  );
};
