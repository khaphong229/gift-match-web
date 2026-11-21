import { AdminConversionAndWithdrawalSettingsView } from '@/features/admin-billing/components/AdminConversionAndWithdrawalSettingsView';

/**
 * Mục 7 — Admin Withdrawal Quota & Coin Conversion Settings page (`/admin/withdrawal-settings`).
 *
 * @returns Admin Conversion & Withdrawal Settings screen defaulting to the `settings` tab.
 */
export default function AdminWithdrawalSettingsPage() {
  return <AdminConversionAndWithdrawalSettingsView initialTab="settings" />;
}
