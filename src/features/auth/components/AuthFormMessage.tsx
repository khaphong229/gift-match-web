/**
 * Dòng thông báo ngắn bên trong form xác thực (lỗi đỏ hoặc thành công xanh), gọn hơn `InlineAlert`.
 */

import { AppIcon } from '@/components/icons';

/**
 * Dòng chữ thông báo kèm icon nhỏ.
 *
 * @param props - Loại thông báo và nội dung.
 * @returns Dòng thông báo trong form.
 */
export const AuthFormMessage = (props: { tone: 'error' | 'success'; message: string }) => (
  <p
    role={props.tone === 'error' ? 'alert' : 'status'}
    className={`flex items-start gap-1.5 px-1 text-xs font-medium sm:text-sm ${
      props.tone === 'error' ? 'text-gm-error' : 'text-gm-success'
    }`}
  >
    <AppIcon
      name={props.tone === 'error' ? 'alert' : 'check'}
      size={15}
      className="mt-0.5 shrink-0"
    />
    {props.message}
  </p>
);
