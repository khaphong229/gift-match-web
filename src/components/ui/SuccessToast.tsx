'use client';

import { Toast } from './Toast';

/**
 * Renders a transient success toast notification that auto-dismisses after 3.5 seconds.
 *
 * @param props - Success message text and close callback.
 * @returns Floating success `Toast` notification.
 */
export const SuccessToast = (props: { message: string; onClose: () => void }) => (
  <Toast
    isOpen
    variant="success"
    title="Thành công"
    message={props.message}
    autoHideMs={3500}
    onClose={props.onClose}
  />
);
