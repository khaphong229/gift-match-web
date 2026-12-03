'use client';

import Image from 'next/image';
import { useState } from 'react';
import { InitialsAvatar } from '@/components/ui';
import type { UserItem } from '../types';
import { resolveUserDisplayName, resolveUserInitials } from '../utils/userFormatters';

/**
 * Renders a user's photo avatar when `photo.path` is valid, falling back to `InitialsAvatar`.
 *
 * @param props - Target user and optional pixel diameter.
 * @returns Circular user avatar element.
 */
export const AdminUserAvatar = (props: { user: UserItem; sizePx?: number }) => {
  const sizePx = props.sizePx ?? 36;
  const photoPath = props.user.photo?.path?.trim();
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const displayName = resolveUserDisplayName(props.user);

  const canRenderImage = Boolean(photoPath && photoPath.length > 0 && failedSrc !== photoPath);

  if (canRenderImage && photoPath) {
    return (
      <div
        style={{ width: sizePx, height: sizePx }}
        className="relative shrink-0 overflow-hidden rounded-full border border-[#ECE6DA] bg-[#F7F5F0]"
      >
        <Image
          src={photoPath}
          alt={displayName}
          width={sizePx}
          height={sizePx}
          unoptimized
          onError={() => {
            setFailedSrc(photoPath);
          }}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <InitialsAvatar
      initials={resolveUserInitials(props.user)}
      bgColor="#4F5BD5"
      textColor="#FFFFFF"
      alt={displayName}
      className={sizePx >= 48 ? 'h-14! w-14! border-0! text-base!' : 'h-9! w-9! border-0! text-xs!'}
    />
  );
};
