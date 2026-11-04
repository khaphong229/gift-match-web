'use client';

import { useTranslations } from 'next-intl';
import type { ChangeEvent } from 'react';
import { ArrowRightIcon, SearchIcon } from '@/components/icons';

// Reusable pill search bar with quick query prompt and submission button. / export const
export const SearchInput = (props: {
  value?: string;
  placeholder?: string;
  onChange?: (e: ChangeEvent<HTMLInputElement>) => void;
  onSubmit?: () => void;
  buttonText?: string;
  className?: string;
  inputClassName?: string;
  variant?: 'minimal' | 'full';
}) => {
  const t = useTranslations('CommonUI');
  const variant = props.variant ?? 'minimal';

  if (variant === 'full') {
    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          props.onSubmit?.();
        }}
        className={`flex h-14 items-center gap-2.5 rounded-full border border-[#E2DED6] bg-white px-2 pl-5 text-[#5B6170] shadow-[0_10px_30px_rgba(10,40,35,0.18)] ${
          props.className ?? ''
        }`}
      >
        <SearchIcon size={20} className="shrink-0 text-[#5B6170]" />
        <input
          type="text"
          value={props.value}
          onChange={props.onChange}
          placeholder={props.placeholder ?? 'Tặng ai, dịp gì? VD: “Mẹ, sinh nhật, 500K”'}
          className={`min-w-0 flex-1 border-none bg-transparent text-base font-medium text-[#1C1F26] outline-none placeholder:text-[#5B6170] ${
            props.inputClassName ?? ''
          }`}
        />
        <button
          type="submit"
          className="inline-flex h-10.5 shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-[#F2B544] px-4.5 text-sm font-bold text-[#1C1F26] transition-transform hover:bg-[#E0A334] active:scale-95"
        >
          <span>{props.buttonText ?? t('find_gifts')}</span>
          <ArrowRightIcon size={16} strokeWidth={2.4} />
        </button>
      </form>
    );
  }

  return (
    <div
      className={`flex h-10.5 cursor-pointer items-center gap-2 rounded-full border border-transparent bg-[#F7F5F0] px-4 text-sm font-medium text-[#5B6170] transition-colors select-none hover:bg-[#EFECE6] ${
        props.className ?? ''
      }`}
    >
      <SearchIcon size={17} className="shrink-0 text-[#5B6170]" />
      <input
        type="text"
        value={props.value}
        onChange={props.onChange}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            props.onSubmit?.();
          }
        }}
        placeholder={props.placeholder ?? 'Tặng ai, dịp gì?'}
        className={`min-w-0 flex-1 border-none bg-transparent text-[#1C1F26] outline-none placeholder:text-[#5B6170] ${
          props.inputClassName ?? ''
        }`}
      />
    </div>
  );
};
