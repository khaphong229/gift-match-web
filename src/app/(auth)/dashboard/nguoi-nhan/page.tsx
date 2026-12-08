import { redirect } from 'next/navigation';

/**
 * Chuyển hướng đường dẫn `/dashboard/nguoi-nhan` cũ sang `/nguoi-nhan`.
 */
export default function LegacyRecipientsRedirectPage(): never {
  redirect('/nguoi-nhan');
}
