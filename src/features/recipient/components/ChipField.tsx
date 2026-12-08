/**
 * ChipField — Nhóm chip chọn lựa có nhãn và dòng lỗi, dùng trong form người nhận.
 */

/**
 * Nhóm chip có nhãn phía trên và dòng lỗi phía dưới.
 *
 * @param props - Nhãn, đánh dấu bắt buộc, lỗi, class và các chip con.
 * @returns Nhóm lựa chọn dạng chip.
 */
export const ChipField = (props: {
  label: string;
  required?: boolean;
  error?: string;
  className?: string;
  children: React.ReactNode;
}) => (
  <fieldset className={`min-w-0 ${props.className ?? ''}`}>
    <legend className="mb-2 text-xs font-semibold text-gm-ink">
      {props.label}
      {props.required && ' *'}
    </legend>
    <div className="flex flex-wrap gap-2">{props.children}</div>
    {props.error && <p className="mt-1.5 text-[13px] font-medium text-gm-error">{props.error}</p>}
  </fieldset>
);
