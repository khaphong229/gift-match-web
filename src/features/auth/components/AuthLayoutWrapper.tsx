/**
 * Khung giao diện xác thực GiftMatch (Figma: `1. Auth Flow`): logo góc trái trên, nền lễ hội có bóng bay,
 * GiGi đi lại vẫy tay chào và card form căn giữa.
 *
 * Thứ tự lớp: nền `z-0` → GiGi `z-10` (không nhận chuột) → header và form `z-20`.
 */

import Link from 'next/link';
import { GigiMark, GigiMascot } from '@/components/icons';
import { Card } from '@/components/ui';
import { AuthSceneBackground } from './AuthSceneBackground';
import { AuthWavingGigi } from './AuthWavingGigi';

/**
 * Khung dùng chung cho các màn đăng nhập, đăng ký, OTP, quên và đặt lại mật khẩu.
 *
 * @param props - Tiêu đề và mô tả trong card, tiêu đề và mô tả phía trên card (màn OTP),
 * độ rộng card (`wide` = 480px) và nội dung card.
 * @returns Trang xác thực căn giữa màn hình.
 */
export const AuthLayoutWrapper = (props: {
  title?: string;
  description?: React.ReactNode;
  heading?: string;
  headingDescription?: React.ReactNode;
  wide?: boolean;
  children: React.ReactNode;
}) => (
  <div className="relative flex min-h-dvh w-full flex-col overflow-x-hidden bg-gm-canvas font-sans text-gm-ink">
    <AuthSceneBackground />
    <AuthWavingGigi />

    <header className="relative z-20 mx-auto flex w-full max-w-[1440px] px-4 py-4 sm:px-8 lg:px-12">
      <Link
        href="/"
        className="inline-flex items-center gap-2.5 text-[22px] font-bold text-gm-ink transition-opacity hover:opacity-90"
      >
        <GigiMark size={32} />
        <span>
          Gift<span className="text-gm-primary">Match</span>
        </span>
      </Link>
    </header>

    <main className="pointer-events-none relative z-20 flex flex-1 flex-col items-center justify-center gap-5 px-4 pt-2 pb-10 md:pb-24">
      {props.heading && (
        <div className="pointer-events-auto flex max-w-[480px] flex-col items-center gap-1.5 text-center">
          <h1 className="text-[28px] leading-tight font-extrabold text-gm-ink">{props.heading}</h1>
          {props.headingDescription && (
            <div className="text-xs font-semibold text-gm-ink-muted">
              {props.headingDescription}
            </div>
          )}
        </div>
      )}

      <Card
        padding="lg"
        radius="lg"
        className={`pointer-events-auto flex w-full flex-col gap-3.5 ${
          props.wide ? 'max-w-[480px]' : 'max-w-[420px]'
        }`}
      >
        {(props.title ?? props.description) && (
          <div className="flex flex-col gap-1 text-center">
            {props.title && (
              <h2 className="text-[22px] leading-tight font-bold text-gm-ink">{props.title}</h2>
            )}
            {props.description && <p className="text-sm text-gm-ink-muted">{props.description}</p>}
          </div>
        )}
        {props.children}
      </Card>

      {/* Màn nhỏ: GiGi đứng gọn phía dưới card thay cho GiGi đi lại */}
      <div aria-hidden="true" className="flex justify-center md:hidden">
        <GigiMascot variant="default" motionState="wave" size={96} alt="" />
      </div>
    </main>
  </div>
);
