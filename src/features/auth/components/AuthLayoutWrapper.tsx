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
  subtitle: React.ReactNode;
  children: React.ReactNode;
  cardClassName?: string;
}) => {
  const t = useTranslations('AuthPage');

  return (
    <div className="relative flex min-h-dvh w-full flex-col items-center justify-center overflow-x-hidden bg-gradient-to-b from-[#eef2f1] via-[#f3f1ec] to-[#f7f5f0] font-sans text-[#1c1f26]">
      {/* Hình nền minh họa lễ hội */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 h-full w-full bg-[url('/assets/auth-bg.svg')] bg-cover bg-bottom bg-no-repeat"
      />

      {/* Header đầu trang với Logo GiftMatch */}
      <header className="absolute top-0 right-0 left-0 z-20 mx-auto flex w-full max-w-[1440px] items-center justify-between px-4 py-3 sm:px-8 sm:py-4 lg:px-12">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-xl font-bold tracking-tight text-[#1c1f26] no-underline transition-opacity hover:opacity-90 sm:gap-2.5 sm:text-2xl"
        >
          <GigiMark size={32} />
          <span>
            Gift
            <span className="text-[#0b6b5d]">Match</span>
          </span>
        </Link>
      </header>

      {/* Khu vực xác thực trung tâm căn giữa màn hình */}
      <section className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-1 flex-col items-center justify-center px-4 pt-14 pb-4 sm:pt-16 sm:pb-6 md:py-6">
        <div className="relative flex w-full flex-col items-center gap-3 sm:gap-4 md:gap-4.5">
          {/* Tiêu đề với huy hiệu nổi */}
          <div className="relative flex flex-col items-center gap-1 text-center sm:gap-1.5">
            <div
              aria-hidden="true"
              className="absolute -top-1 -left-20 hidden rounded-[18px_18px_18px_4px] border border-[#dad6ce] bg-[#f2b544] px-3 py-1 text-xs font-bold text-[#1c1f26] shadow-xs md:block lg:-left-24 lg:text-sm"
            >
              {t('badge_welcome')}
            </div>

            <div
              aria-hidden="true"
              className="absolute -top-1 -right-24 hidden rounded-[18px_18px_4px_18px] border border-[#dad6ce] bg-[#4f5bd5] px-3 py-1 text-xs font-bold text-white shadow-xs md:block lg:-right-28 lg:text-sm"
            >
              {t('badge_birthday')}
            </div>

            <div className="text-[10px] font-bold tracking-[0.08em] text-[#0b6b5d] uppercase sm:text-xs sm:tracking-[0.1em]">
              {props.eyebrow}
            </div>

            <h1 className="text-xl font-bold tracking-tight whitespace-pre-line text-[#1c1f26] sm:text-2xl sm:leading-snug md:text-3xl">
              {props.title}
            </h1>

            <div className="max-w-[480px] text-[11px] font-medium text-[#5b6170] sm:text-xs">
              {props.subtitle}
            </div>
          </div>

          {/* Khung Card xác thực chính */}
          <div
            className={`relative flex w-full flex-col rounded-2xl border border-[#dad6ce] bg-white px-5 py-4.5 shadow-[0_8px_30px_rgba(28,31,38,0.06)] sm:rounded-3xl sm:px-7 sm:py-6 ${
              props.cardClassName ?? 'max-w-[420px]'
            }`}
          >
            {props.children}
          </div>
        </div>

        {/* Linh vật GiGi trang trí */}
        <aside
          aria-hidden="true"
          className="pointer-events-none absolute bottom-3 left-4 z-10 hidden md:block lg:bottom-4 lg:left-8 xl:bottom-6 xl:left-12"
        >
          <Image
            src={gigiDefault}
            alt="GiGi Mascot"
            width={140}
            height={140}
            className="w-[90px] drop-shadow-md sm:w-[110px] lg:w-[130px] xl:w-[145px]"
          />
        </aside>
      </section>
    </div>
  );
};
