import { AdminConversionAndWithdrawalSettingsView } from '@/features/admin-billing/components/AdminConversionAndWithdrawalSettingsView';

/**
 * Mục 7 — Admin Coin Conversion Rules page (`/admin/coin-conversion-rules`).
 *
 * @returns Admin Conversion & Withdrawal Settings screen defaulting to the `conversion` tab.
 */
export default function AdminCoinConversionRulesPage() {
  return <AdminConversionAndWithdrawalSettingsView initialTab="conversion" />;
}
