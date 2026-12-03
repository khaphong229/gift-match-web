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
  error?: string;
  onChange: (value: T) => void;
}) => (
  <fieldset>
    <legend className={ADMIN_LABEL_CLASS}>
      {props.label}
      {props.required && <span className="ml-0.5 text-gm-error">*</span>}
    </legend>
    <div className="grid grid-cols-2 gap-2">
      {props.options.map((option) => {
        const isChecked = option.value === props.value;
        return (
          <label
            key={option.value}
            className={`flex cursor-pointer flex-col gap-0.5 rounded-xl border px-3.5 py-2.5 transition-all has-focus-visible:ring-4 has-focus-visible:ring-gm-primary/20 ${
              isChecked
                ? 'border-gm-primary bg-gm-primary-soft'
                : 'border-[#DAD6CE] bg-white hover:border-[#C9C5BD] hover:bg-[#FAF9F5]'
            }`}
          >
            <input
              type="radio"
              name={props.name}
              value={option.value}
              checked={isChecked}
              onChange={() => {
                props.onChange(option.value);
              }}
              className="sr-only"
            />
            <span
              className={`text-sm font-semibold ${isChecked ? 'text-gm-primary-ink' : 'text-gm-ink'}`}
            >
              {option.label}
            </span>
            {option.description && (
              <span className="text-[11px] text-gm-ink-muted">{option.description}</span>
            )}
          </label>
        );
      })}
    </div>
    {props.error && <p className="mt-1.5 text-xs font-medium text-gm-error">{props.error}</p>}
  </fieldset>
);
