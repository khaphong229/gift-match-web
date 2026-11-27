import { AdminUserWalletsAndLedgerView } from '@/features/admin-billing/components/AdminUserWalletsAndLedgerView';

/**
 * Mục 9 — Read-Only Admin User Wallets page (`/admin/wallets`).
 *
 * @returns Admin User Wallets & Ledger screen defaulting to the `wallets` tab.
 */
export default function AdminWalletsPage() {
  return <AdminUserWalletsAndLedgerView initialTab="wallets" />;
}
