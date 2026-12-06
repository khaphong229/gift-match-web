/**
 * Khung giao diện xác thực GiftMatch: header logo, nền lễ hội, tiêu đề kèm bong bóng chào,
 * card form căn giữa và mascot GiGi góc trái dưới.
 */

import Link from 'next/link';
import type { GigiVariant } from '@/components/icons';
import { GigiMark, GigiMascot } from '@/components/icons';
import { Card } from '@/components/ui';

/**
 * Khung dùng chung cho các màn đăng nhập, đăng ký, OTP, quên và đặt lại mật khẩu.
 *
 * @param props - Nhãn nhỏ, tiêu đề, mô tả, tiêu đề card, bong bóng chào, nút góc phải header,
 * biểu cảm mascot, độ rộng card và nội dung card.
 * @returns Trang xác thực căn giữa màn hình.
 */
export const AuthLayoutWrapper = (props: {
  eyebrow: string;
  title: string;
  subtitle?: React.ReactNode;
  cardTitle?: string;
  bubbleLeft?: string;
  bubbleRight?: string;
  headerAction?: React.ReactNode;
  mascotVariant?: GigiVariant;
  cardClassName?: string;
  children: React.ReactNode;
}) => (
  <div className="relative flex min-h-dvh w-full flex-col items-center justify-center overflow-x-hidden bg-gm-canvas font-sans text-gm-ink">
    {/* Hình nền minh họa lễ hội */}
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 bg-[url('/assets/auth-bg.svg')] bg-cover bg-bottom bg-no-repeat"
    />

    <header className="absolute inset-x-0 top-0 z-20 mx-auto flex w-full max-w-[1440px] items-center justify-between px-4 py-3 sm:px-8 sm:py-4 lg:px-12">
      <Link
        href="/"
        className="inline-flex items-center gap-2 text-xl font-bold text-gm-ink transition-opacity hover:opacity-90 sm:gap-2.5 sm:text-2xl"
      >
        <GigiMark size={32} />
        <span>
          Gift<span className="text-gm-primary">Match</span>
        </span>
      </Link>
      {props.headerAction}
    </header>

    <section className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-1 flex-col items-center justify-center px-4 pt-16 pb-6 md:py-6">
      <div className="relative flex w-full flex-col items-center gap-4">
        <div className="relative flex flex-col items-center gap-1.5 text-center">
          {props.bubbleLeft && (
            <span
              aria-hidden="true"
              className="absolute -top-1 -left-20 hidden rounded-2xl rounded-bl-sm border border-gm-outline bg-gm-coin-soft px-3 py-1 text-xs font-semibold text-gm-ink shadow-gm-card-sm md:block lg:-left-24 lg:text-sm"
            >
              {props.bubbleLeft}
            </span>
          )}
          {props.bubbleRight && (
            <span
              aria-hidden="true"
              className="absolute -top-1 -right-24 hidden rounded-2xl rounded-br-sm bg-gm-primary px-3 py-1 text-xs font-semibold text-white shadow-gm-card-sm md:block lg:-right-28 lg:text-sm"
            >
              {props.bubbleRight}
            </span>
          )}

          <p className="text-xs font-semibold tracking-widest text-gm-primary-ink uppercase">
            {props.eyebrow}
          </p>
          <h1 className="text-2xl font-bold whitespace-pre-line text-gm-ink sm:leading-snug md:text-3xl">
            {props.title}
          </h1>
          {props.subtitle && (
            <div className="max-w-[480px] text-xs text-gm-ink-muted sm:text-sm">
              {props.subtitle}
            </div>
          )}
        </div>

        <Card
          padding="lg"
          radius="lg"
          className={`flex w-full flex-col shadow-gm-card-hover ${props.cardClassName ?? 'max-w-[420px]'}`}
        >
          {props.cardTitle && (
            <h2 className="mb-4 text-center text-xl font-bold text-gm-ink">{props.cardTitle}</h2>
          )}
          {props.children}
        </Card>
      </div>

      {/* Linh vật GiGi trang trí */}
      <aside
        aria-hidden="true"
        className="pointer-events-none absolute bottom-3 left-4 hidden md:block lg:bottom-4 lg:left-8 xl:bottom-6 xl:left-12"
      >
        <GigiMascot
          variant={props.mascotVariant ?? 'default'}
          size={130}
          className="drop-shadow-md xl:size-36"
        />
      </aside>
    </section>
  </div>
);
