'use client';

import { useEffect, useState } from 'react';
import { IconButton } from '@/components/ui';

/**
 * Copies a promo code string to the clipboard safely.
 *
 * @param text - Code string to copy.
 * @returns `true` if clipboard write succeeded.
 */
export const copyPoolCodeSafely = async (text: string): Promise<boolean> => {
  if (typeof navigator === 'undefined' || !navigator.clipboard) {
    return false;
  }
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
};

/**
 * Renders an inline discount code with a compact copy button for table rows (`SINGLE_CODE`).
 *
 * @param props - Decrypted `code` (when available) and fallback `maskedCode`.
 * @returns Compact inline code & copy action.
 */
export const InlineVoucherCodeCopyBadge = (props: {
  code: string | null;
  maskedCode: string | null;
}) => {
  const [isCopied, setIsCopied] = useState(false);

  useEffect(() => {
    const timerId = isCopied
      ? window.setTimeout(() => {
          setIsCopied(false);
        }, 2000)
      : null;
    return () => {
      if (timerId !== null) {
        window.clearTimeout(timerId);
      }
    };
  }, [isCopied]);

  const displayCode = props.code ?? props.maskedCode;
  if (!displayCode) {
    return null;
  }

  return (
    <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
      <span className="font-mono text-xs font-bold tracking-wider text-gm-primary select-all">
        {displayCode}
      </span>
      {props.code && (
        <IconButton
          icon={isCopied ? 'check' : 'copy'}
          variant={isCopied ? 'success' : 'neutral'}
          size="sm"
          label={isCopied ? 'Đã chép' : 'Sao chép'}
          onClick={async () => {
            setIsCopied(await copyPoolCodeSafely(props.code ?? ''));
          }}
        />
      )}
    </div>
  );
};
