import { AdminUserWalletsAndLedgerView } from '@/features/admin-billing/components/AdminUserWalletsAndLedgerView';

/**
 * Mục 9 — Read-Only Admin Immutable Coin Ledger page (`/admin/wallet/ledger`).
 *
 * @returns Admin User Wallets & Ledger screen defaulting to the `ledger` tab.
 */
export default function AdminWalletLedgerPage() {
  return <AdminUserWalletsAndLedgerView initialTab="ledger" />;
}
