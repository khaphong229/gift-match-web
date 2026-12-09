/**
 * Supported modal slugs coordinated via `/vi-xu?modal=<slug>`.
 *
 * @public
 */
export type WalletModalType =
  | 'checkin'
  | 'ledger'
  | 'lucky-spin'
  | 'swipe'
  | 'video'
  | 'referral'
  | 'vouchers'
  | 'voucher-vault'
  | 'withdrawal';

/**
 * Compact recent ledger entry returned inside `GET /wallet` and `POST /wallet/checkin`.
 *
 * @public
 */
export type WalletRecentLedgerEntryDto = {
  id: number | string;
  userId: number;
  amount: number;
  balanceAfter: number;
  reasonCode: string;
  refId: string | null;
  idempotencyKey: string | null;
  createdAt: string;
};

/**
 * Wallet overview payload returned by `GET /wallet` (`SVC-5`).
 *
 * @public
 */
export type WalletResponseDto = {
  userId: number;
  coinBalance: number;
  availableCoin: number;
  lockedCoin: number;
  totalCoin: number;
  currentStreak: number;
  lastCheckinDate: string | null;
  todayCheckedIn: boolean;
  todaySpinsLeft: number;
  ledgers: WalletRecentLedgerEntryDto[];
  deadLetterQueueCount: number;
};

/**
 * Single day reward tier inside `CheckinStatusResponseDto.rewardPolicy.schedule`.
 *
 * @public
 */
export type CheckinRewardScheduleItemDto = {
  streakDay: number;
  coins: number;
};

/**
 * Server-configured streak reward policy returned by `GET /wallet/checkin/status`.
 *
 * @public
 */
export type CheckinRewardPolicyDto = {
  version: number | string;
  baseCoins: number;
  milestoneStreakDays: number;
  milestoneCoins: number;
  schedule: CheckinRewardScheduleItemDto[];
};

/**
 * Daily check-in cell returned inside `CheckinStatusResponseDto.calendar`.
 *
 * @public
 */
export type CheckinCalendarDayDto = {
  date: string;
  checkedIn: boolean;
  streakDay: number | null;
  coinsEarned: number | null;
};

/**
 * Query parameters accepted by `GET /wallet/checkin/status`.
 *
 * @public
 */
export type CheckinStatusQueryParams = {
  month?: string;
};

/**
 * Monthly check-in status and streak calendar returned by `GET /wallet/checkin/status`.
 *
 * @public
 */
export type CheckinStatusResponseDto = {
  userId: number;
  today: string;
  timezone: 'Asia/Ho_Chi_Minh';
  todayCheckedIn: boolean;
  lastCheckinDate: string | null;
  storedStreak: number;
  currentStreak: number;
  nextStreakDay: number;
  streakBroken: boolean;
  todayRewardCoins: number;
  rewardPolicy: CheckinRewardPolicyDto;
  month: string;
  checkedInDates: string[];
  calendar: CheckinCalendarDayDto[];
};

/**
 * Response payload returned by `POST /wallet/checkin` (`200 OK`).
 *
 * @public
 */
export type CheckinSubmitResponseDto = {
  userId: number;
  coinsEarned: number;
  currentStreak: number;
  coinBalance: number;
  ledger: WalletRecentLedgerEntryDto;
};

/**
 * Direction of a ledger entry returned by `GET /wallet/ledger`.
 *
 * @public
 */
export type WalletLedgerEntryType = 'CREDIT' | 'DEBIT';

/**
 * Filter tab options for ledger entry direction.
 *
 * @public
 */
export type WalletLedgerFilterType = 'ALL' | WalletLedgerEntryType;

/**
 * Sort expressions accepted by `GET /wallet/ledger`.
 *
 * @public
 */
export type WalletLedgerSortOption =
  | 'createdAt:desc'
  | 'createdAt:asc'
  | 'amount:desc'
  | 'amount:asc'
  | 'id:desc'
  | 'id:asc';

/**
 * Query parameters accepted by `GET /wallet/ledger`.
 *
 * @public
 */
export type WalletLedgerQueryParams = {
  page?: number;
  pageSize?: number;
  type?: WalletLedgerFilterType;
  source?: string;
  month?: string;
  sort?: WalletLedgerSortOption;
};

/**
 * Detailed ledger entry item returned by `GET /wallet/ledger`.
 *
 * @public
 */
export type WalletLedgerItemDto = {
  id: number | string;
  userId: number;
  type: WalletLedgerEntryType;
  amount: number;
  balanceAfter: number;
  source: string | null;
  reasonCode: string;
  refType: string | null;
  refId: string | null;
  description: string | null;
  createdAt: string;
};

/**
 * Pagination metadata object returned inside `GET /wallet/ledger`.
 *
 * @public
 */
export type WalletLedgerMetaDto = {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
};

/**
 * Paginated ledger response payload returned by `GET /wallet/ledger`.
 *
 * @public
 */
export type WalletLedgerResponseDto = {
  userId: number;
  items?: WalletLedgerItemDto[];
  data?: WalletLedgerItemDto[];
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasNextPage: boolean;
  meta?: WalletLedgerMetaDto;
};

/**
 * Async request lifecycle status for wallet slices.
 */
type WalletAsyncStatus = 'idle' | 'loading' | 'succeeded' | 'failed';

/**
 * Active filter state for the paginated wallet ledger modal.
 */
export type WalletLedgerFiltersState = {
  page: number;
  pageSize: number;
  type: WalletLedgerFilterType;
  month: string;
  sort: WalletLedgerSortOption;
  source: string;
};

/**
 * Payload used to synchronize `state.wallet.wallet` after a Lucky Spin animation completes.
 *
 * @public
 */
export type WalletLuckySpinSyncPayload = {
  coinBalance: number;
  availableCoin: number;
  lockedCoin: number;
  remainingFreeSpinsToday: number;
};

/**
 * Redux state shape for the Gift Coin Wallet feature (`state.wallet`).
 */
export type WalletState = {
  wallet: WalletResponseDto | null;
  overviewStatus: WalletAsyncStatus;
  overviewError: string | null;

  checkinStatus: CheckinStatusResponseDto | null;
  checkinFetchStatus: WalletAsyncStatus;
  checkinFetchError: string | null;
  checkinSelectedMonth: string;

  checkinSubmitStatus: WalletAsyncStatus;
  checkinSubmitError: string | null;
  lastCheckinCoinsEarned: number | null;
  alreadyCheckedInNotice: boolean;

  ledgerItems: WalletLedgerItemDto[];
  ledgerPage: number;
  ledgerPageSize: number;
  ledgerTotal: number;
  ledgerTotalPages: number;
  ledgerHasNextPage: boolean;
  ledgerStatus: WalletAsyncStatus;
  ledgerError: string | null;
  ledgerFilters: WalletLedgerFiltersState;
};
