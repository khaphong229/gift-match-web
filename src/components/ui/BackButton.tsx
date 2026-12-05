'use client';

import { useRouter } from 'next/navigation';
import { ArrowLeftIcon } from '@/components/icons';

export type BackButtonProps = {
  fallbackHref: string;
  label: string;
  onClick?: () => void;
  className?: string;
};

/**
 * Renders a rounded back navigation button with safe history fallback.
 *
 * @param props - Fallback route, button label, optional click override, and extra class names.
 * @returns Interactive back button element matching GiftMatch checkout navigation.
 */
export const BackButton = (props: BackButtonProps) => {
  const router = useRouter();

  const handleClick = () => {
    if (props.onClick) {
      props.onClick();
      return;
    }

    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.back();
      return;
    }

    router.push(props.fallbackHref);
  };

  return (
    <button
      type="button"
      onClick={handleClick}
      className={`inline-flex h-9.5 cursor-pointer items-center gap-1.5 self-start rounded-full border border-[#ECE6DA] bg-white pr-3.5 pl-2.5 text-sm font-semibold text-[#23272D] transition-colors hover:bg-[#FCF9F2] ${
        props.className ?? ''
      }`}
    >
      <ArrowLeftIcon size={17} />
      <span>{props.label}</span>
    </button>
  );
};
