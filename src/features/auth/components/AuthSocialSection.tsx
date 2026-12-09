/**
 * Khối đăng nhập nhanh bằng Google, dòng chuyển giữa đăng nhập/đăng ký và liên kết quay lại
 * ở chân card xác thực.
 */

import { googleLogo } from '@assets';
import Image from 'next/image';
import Link from 'next/link';
import { AppIcon } from '@/components/icons';
import { Button } from '@/components/ui';

/**
 * Đường kẻ "hoặc" kèm nút Google.
 *
 * @param props - Trạng thái đang tải, đang xử lý Google và hàm bấm.
 * @returns Khối đăng nhập Google.
 */
export const AuthGoogleSection = (props: {
  isDisabled: boolean;
  isGoogleLoading: boolean;
  onClick: () => void;
}) => (
  <>
    <div className="flex items-center gap-3 text-xs text-gm-ink-muted">
      <span className="h-px flex-1 bg-gm-outline" />
      hoặc đăng nhập nhanh
      <span className="h-px flex-1 bg-gm-outline" />
    </div>
    <Button
      variant="secondary"
      size="md"
      fullWidth
      disabled={props.isDisabled}
      isLoading={props.isGoogleLoading}
      loadingText="Đang kết nối Google..."
      leftIcon={<Image src={googleLogo} alt="" width={18} height={18} />}
      onClick={props.onClick}
    >
      Google
    </Button>
  </>
);

/**
 * Dòng gợi ý chuyển màn, vd `Bạn chưa có tài khoản? Đăng ký ngay`.
 *
 * @param props - Câu hỏi, nhãn link và đích đến.
 * @returns Dòng chuyển màn.
 */
export const AuthSwitchLink = (props: { prompt: string; label: string; href: string }) => (
  <p className="text-center text-sm text-gm-ink-muted">
    {`${props.prompt} `}
    <Link
      href={props.href}
      className="inline-flex min-h-9 items-center py-1.5 font-semibold text-gm-primary-ink underline underline-offset-2 hover:text-gm-primary"
    >
      {props.label}
    </Link>
  </p>
);

/**
 * Liên kết quay lại đặt ở chân card, vd `← Quay lại đăng nhập`.
 *
 * @param props - Nhãn và đích đến.
 * @returns Liên kết quay lại căn giữa.
 */
export const AuthBackLink = (props: { label: string; href: string }) => (
  <Link
    href={props.href}
    className="inline-flex min-h-9 items-center justify-center gap-1.5 self-center py-1.5 text-sm font-semibold text-gm-ink-secondary transition-colors hover:text-gm-primary-ink"
  >
    <AppIcon name="arrow-left" size={15} />
    {props.label}
  </Link>
);
