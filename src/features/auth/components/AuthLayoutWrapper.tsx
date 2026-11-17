/**
 * Khung layout bao bọc giao diện xác thực GiftMatch (header, background lễ hội, mascot GiGi).
 */

'use client';

import { gigiDefault } from '@assets';
import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { GigiMark } from '@/components/icons';
import { Link } from '@/libs/I18nNavigation';

/**
 * Component khung layout xác thực dùng chung cho Đăng nhập và Đăng ký.
 *
 * @param props - Thuộc tính component gồm tiêu đề, phụ đề và nội dung thẻ form.
 * @returns Khung giao diện xác thực căn giữa.
 */
export const AuthLayoutWrapper = (props: {
  eyebrow: string;
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) => {
  const t = useTranslations('AuthPage');

  return (
    <div className="relative flex min-h-screen w-full flex-col items-center justify-center overflow-x-hidden bg-gradient-to-b from-[#eef2f1] via-[#f3f1ec] to-[#f7f5f0] font-sans text-[#1c1f26]">
      {/* Hình nền minh họa lễ hội */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 h-full w-full bg-[url('/assets/auth-bg.svg')] bg-cover bg-bottom bg-no-repeat"
      />

      {/* Header đầu trang với Logo GiftMatch */}
      <header className="absolute top-0 right-0 left-0 z-20 mx-auto flex w-full max-w-[1440px] items-center justify-between px-6 py-6 sm:px-12">
        <Link
          href="/"
          className="inline-flex items-center gap-2.5 text-2xl font-bold tracking-tight text-[#1c1f26] no-underline transition-opacity hover:opacity-90"
        >
          <GigiMark size={36} />
          <span>
            Gift
            <span className="text-[#0b6b5d]">Match</span>
          </span>
        </Link>
      </header>

      {/* Khu vực xác thực trung tâm căn giữa màn hình */}
      <section className="relative z-10 mx-auto flex min-h-screen w-full max-w-[1440px] flex-1 flex-col items-center justify-center px-4 py-20 sm:px-6">
        <div className="relative flex w-full flex-col items-center gap-5 sm:gap-6">
          {/* Tiêu đề với huy hiệu nổi */}
          <div className="relative flex flex-col items-center gap-2 text-center">
            <div
              aria-hidden="true"
              className="absolute -top-1.5 -left-24 hidden rounded-[22px_22px_22px_6px] border border-[#dad6ce] bg-[#f2b544] px-4 py-2 text-base leading-6 font-bold text-[#1c1f26] shadow-[0_1px_2px_rgba(28,31,38,0.06),0_4px_14px_rgba(28,31,38,0.06)] md:block lg:-left-28"
            >
              {t('badge_welcome')}
            </div>

            <div
              aria-hidden="true"
              className="absolute -top-1.5 -right-28 hidden rounded-[22px_22px_6px_22px] border border-[#dad6ce] bg-[#4f5bd5] px-4 py-2 text-base leading-6 font-bold text-white shadow-[0_1px_2px_rgba(28,31,38,0.06),0_4px_14px_rgba(28,31,38,0.06)] md:block lg:-right-32"
            >
              {t('badge_birthday')}
            </div>

            <div className="text-xs font-bold tracking-[0.1em] text-[#0b6b5d] uppercase">
              {props.eyebrow}
            </div>

            <h1 className="text-3xl font-bold tracking-tight whitespace-pre-line text-[#1c1f26] sm:text-4xl sm:leading-tight lg:text-[40px]">
              {props.title}
            </h1>

            <p className="max-w-[460px] text-xs font-medium text-[#5b6170] sm:text-sm">
              {props.subtitle}
            </p>
          </div>

          {/* Khung Card xác thực chính */}
          <div className="relative flex w-full max-w-[440px] flex-col rounded-[32px] border border-[#dad6ce] bg-white p-6 shadow-[0_12px_36px_rgba(28,31,38,0.08)] sm:p-8">
            {props.children}
          </div>
        </div>

        {/* Linh vật GiGi trang trí */}
        <aside
          aria-hidden="true"
          className="pointer-events-none absolute bottom-4 left-4 z-10 hidden sm:bottom-6 sm:left-8 md:block lg:bottom-8 lg:left-12 xl:left-16"
        >
          <Image
            src={gigiDefault}
            alt="GiGi Mascot"
            width={170}
            height={170}
            className="w-[120px] drop-shadow-md sm:w-[140px] lg:w-[160px]"
          />
        </aside>
      </section>
    </div>
  );
};
