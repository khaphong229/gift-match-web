'use client';

import { useEffect } from 'react';
import { InlineAlert } from './InlineAlert';

export const SuccessToast = (props: { message: string; onClose: () => void }) => {
  const { message, onClose } = props;

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      onClose();
    }, 3500);
    return () => {
      window.clearTimeout(timeout);
    };
  }, [message, onClose]);

  return (
    /* oxlint-disable jsx-a11y/prefer-tag-over-role -- this is a toast, not a form output. */
    <div
      role="status"
      aria-live="polite"
      className="fixed right-4 bottom-24 z-[70] w-[calc(100vw-2rem)] max-w-sm"
    >
      <InlineAlert variant="success" title="Thành công" message={message} onClose={onClose} />
    </div>
    /* oxlint-enable jsx-a11y/prefer-tag-over-role */
  );
};
