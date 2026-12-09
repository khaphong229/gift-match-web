'use client';

import { useState } from 'react';

type AvatarSize = 'sm' | 'md' | 'lg' | 'xl';

const sizeMap: Record<AvatarSize, { sizeClasses: string; textClasses: string; pixels: number }> = {
  sm: { sizeClasses: 'w-7 h-7', textClasses: 'text-[10px]', pixels: 28 },
  md: { sizeClasses: 'w-10 h-10', textClasses: 'text-xs', pixels: 40 },
  lg: { sizeClasses: 'w-14 h-14', textClasses: 'text-base', pixels: 56 },
  xl: { sizeClasses: 'w-22 h-22', textClasses: 'text-2xl', pixels: 88 },
};

/**
 * Avatar tròn: hiện ảnh khi có `imageUrl`, ngược lại (hoặc khi ảnh lỗi) hiện chữ cái viết tắt.
 *
 * @param props - Chữ viết tắt, ảnh tuỳ chọn, kích thước và màu.
 * @returns Avatar người dùng hoặc người nhận.
 */
export const InitialsAvatar = (props: {
  initials: string;
  imageUrl?: string | null;
  size?: AvatarSize;
  bgColor?: string;
  textColor?: string;
  className?: string;
  alt?: string;
}) => {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const size = props.size ?? 'md';
  const conf = sizeMap[size];
  const bg = props.bgColor ?? '#EF6B5B';
  const text = props.textColor ?? '#FFFFFF';
  const imageUrl = props.imageUrl && props.imageUrl !== failedUrl ? props.imageUrl : null;

  if (imageUrl) {
    return (
      /* oxlint-disable-next-line nextjs/no-img-element */
      <img
        src={imageUrl}
        alt={props.alt ?? props.initials}
        width={conf.pixels}
        height={conf.pixels}
        referrerPolicy="no-referrer"
        onError={() => {
          setFailedUrl(imageUrl);
        }}
        className={`shrink-0 rounded-full border border-[#ECE6DA] object-cover ${conf.sizeClasses} ${props.className ?? ''}`}
      />
    );
  }

  return (
    <div
      aria-label={props.alt ?? props.initials}
      style={{ backgroundColor: bg, color: text }}
      className={`inline-flex shrink-0 items-center justify-center rounded-full border border-[#ECE6DA] font-sans font-bold select-none ${
        conf.sizeClasses
      } ${conf.textClasses} ${props.className ?? ''}`}
    >
      {props.initials.toUpperCase().slice(0, 3)}
    </div>
  );
};
