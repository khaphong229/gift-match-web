'use client';

import { useState } from 'react';
import { InitialsAvatar } from '@/components/ui';
import { resolveAvatarUrl } from '@/utils/UserAvatar';
import type { UserItem } from '../types';
import { resolveUserDisplayName, resolveUserInitials } from '../utils/userFormatters';

/**
 * Renders a user's avatar (`avatarUrl ?? photo.path`), falling back to `InitialsAvatar`.
 *
 * @param props - Target user and optional pixel diameter.
 * @returns Circular user avatar element.
 */
export const AdminUserAvatar = (props: { user: UserItem; sizePx?: number }) => {
  const sizePx = props.sizePx ?? 36;
  const avatarSrc = resolveAvatarUrl(props.user);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const displayName = resolveUserDisplayName(props.user);

  const canRenderImage = Boolean(avatarSrc && avatarSrc.length > 0 && failedSrc !== avatarSrc);

  if (canRenderImage && avatarSrc) {
    return (
      <div
        style={{ width: sizePx, height: sizePx }}
        className="relative shrink-0 overflow-hidden rounded-full border border-[#ECE6DA] bg-[#F7F5F0]"
      >
        {/* oxlint-disable-next-line nextjs/no-img-element */}
        <img
          src={avatarSrc}
          alt={displayName}
          width={sizePx}
          height={sizePx}
          referrerPolicy="no-referrer"
          onError={() => {
            setFailedSrc(avatarSrc);
          }}
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  return (
    <InitialsAvatar
      initials={resolveUserInitials(props.user)}
      bgColor="#FDE8E1"
      textColor="#D95D4C"
      alt={displayName}
      className={sizePx >= 48 ? 'h-14! w-14! border-0! text-base!' : 'h-9! w-9! border-0! text-xs!'}
    />
  );
};
