'use client';

/**
 * Màn hình phụ Lịch sử Giới thiệu Bạn bè (`ReferralHistoryPanel`) hiển thị ngay bên trong
 * `ReferralModal` (quay về màn chính qua nút `onBack` trên header của `Modal`),
 * hỗ trợ lọc theo trạng thái xét duyệt và phân trang `GET /referrals/history`.
 */

import { Badge, Button, CoinBadge, EmptyState, InitialsAvatar, Toast } from '@/components/ui';
import { formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import type {
  ReferralHistoryFiltersState,
  ReferralHistoryItemDto,
  ReferralRecordStatus,
  ReferralVoucherPaginationMetaDto,
} from '@/features/wallet/types/referralVoucher.types';
import { ReferralHistoryStatusFilterSchema } from '@/validations/ReferralValidation';

const STATUS_FILTER_OPTIONS: readonly ('ALL' | ReferralRecordStatus)[] = [
  'ALL',
  'PENDING_ELIGIBILITY',
  'REWARDED',
  'POLICY_BLOCKED',
  'REJECTED',
];

const AVATAR_PALETTE: readonly { bg: string; text: string }[] = [
  { bg: '#ECFDF5', text: '#15803D' },
  { bg: '#FDF3D8', text: '#7A5300' },
  { bg: '#FDE8E1', text: '#D95D4C' },
  { bg: '#FDE8E1', text: '#D95D4C' },
];

/**
 * Picks a deterministic pastel avatar color pair from a numeric user identifier.
 *
 * @param seed - Numeric user or record ID.
 * @returns Background and text hex color pair.
 */
const pickAvatarColors = (seed: number) => {
  const index = Math.abs(Math.trunc(seed)) % AVATAR_PALETTE.length;
  return AVATAR_PALETTE[index] ?? { bg: '#ECFDF5', text: '#15803D' };
};

/**
 * Maps a `ReferralRecordStatus` to a UI Kit `Badge` variant.
 *
 * @param status - Backend referral status value.
 * @returns Matching `Badge` variant.
 */
const resolveReferralStatusBadgeVariant = (status: ReferralRecordStatus) => {
  if (status === 'REWARDED') {
    return 'success';
  }
  if (status === 'PENDING_ELIGIBILITY') {
    return 'warning';
  }
  if (status === 'POLICY_BLOCKED' || status === 'REJECTED') {
    return 'error';
  }
  return 'neutral';
};

/**
 * Computes the effective coin reward amount displayed for a referral history row.
 *
 * @param item - Referral history item DTO.
 * @returns Non-negative coin amount earned for the current user's role.
 */
const resolveHistoryRowCoins = (item: ReferralHistoryItemDto): number => {
  if (item.coinsEarned > 0) {
    return item.coinsEarned;
  }
  if (item.role === 'REFERRER') {
    return item.referrerCoinsRewarded;
  }
  return item.refereeCoinsRewarded;
};

/**
 * Maps a referral record status to its Vietnamese badge label.
 *
 * @param status - Referral record status enum.
 * @returns Vietnamese badge label.
 */
const resolveStatusLabel = (status: ReferralRecordStatus): string => {
  if (status === 'REWARDED') {
    return 'Đã thưởng xu';
  }
  if (status === 'PENDING_ELIGIBILITY') {
    return 'Chờ xét duyệt';
  }
  if (status === 'POLICY_BLOCKED') {
    return 'Chặn chính sách';
  }
  return 'Từ chối';
};

/**
 * Maps a referral history status filter option to its Vietnamese pill label.
 *
 * @param option - Filter status value or `ALL`.
 * @returns Vietnamese filter pill label.
 */
const renderFilterLabel = (option: 'ALL' | ReferralRecordStatus): string => {
  if (option === 'ALL') {
    return 'Tất cả';
  }
  if (option === 'PENDING_ELIGIBILITY') {
    return 'Chờ xét duyệt';
  }
  if (option === 'REWARDED') {
    return 'Đã thưởng xu';
  }
  if (option === 'POLICY_BLOCKED') {
    return 'Chặn chính sách';
  }
  return 'Từ chối';
};

/**
 * Renders a single referral history record row inspired by `Coin-Wallet-yndy-ln09.html`.
 *
 * @param props - Referral history item DTO.
 * @returns Styled list row with `InitialsAvatar`, status `Badge`, and `CoinBadge`.
 */
const ReferralHistoryRow = (props: { item: ReferralHistoryItemDto }) => {
  const { item } = props;
  const counterpartId = item.role === 'REFERRER' ? item.referredUserId : item.referrerUserId;
  const palette = pickAvatarColors(counterpartId);
  const initials = item.role === 'REFERRER' ? `U${counterpartId}` : item.referralCode.slice(0, 2);
  const resolvedCoins = resolveHistoryRowCoins(item);

  const roleTitle =
    item.role === 'REFERRER'
      ? `Bạn đã mời thành viên #${item.referredUserId}`
      : `Bạn nhập mã mời ${item.referralCode}`;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#ECE6DA] bg-white px-4 py-3.5 transition-colors hover:bg-[#FCF9F2]">
      <div className="flex min-w-0 items-center gap-3">
        <InitialsAvatar
          initials={initials}
          size="md"
          bgColor={palette.bg}
          textColor={palette.text}
        />
        <div className="min-w-0">
          <p className="truncate text-sm font-bold text-[#23272D]">{roleTitle}</p>
          <p className="mt-0.5 text-xs font-medium text-[#7D828A]">
            {`${formatDateTimeVi(item.rewardedAt ?? item.createdAt)} · Mã ${item.referralCode}`}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2.5">
        {resolvedCoins > 0 && <CoinBadge amount={resolvedCoins} size="sm" showPlus />}
        <Badge variant={resolveReferralStatusBadgeVariant(item.status)}>
          {resolveStatusLabel(item.status)}
        </Badge>
      </div>
    </div>
  );
};

/**
 * Renders the list area (skeletons, empty state, or rows) for `ReferralHistoryPanel`.
 *
 * @param props - Loading flag and referral history items.
 * @returns List section JSX.
 */
const ReferralHistoryListContent = (props: {
  isLoading: boolean;
  items: ReferralHistoryItemDto[];
}) => {
  if (props.isLoading) {
    return (
      <div className="flex flex-col gap-2.5" aria-busy="true">
        {[1, 2, 3, 4].map((skeletonId) => (
          <div
            key={skeletonId}
            className="h-17 animate-pulse rounded-2xl border border-[#ECE6DA] bg-[#F3EFE6]"
          />
        ))}
      </div>
    );
  }

  if (props.items.length === 0) {
    return (
      <EmptyState
        mascotVariant="coin"
        mascotSize={88}
        title="Chưa có lịch sử giới thiệu"
        description="Hãy sao chép mã hoặc link mời gửi cho bạn bè để bắt đầu tích lũy Gift Coin."
      />
    );
  }

  return (
    <div className="flex flex-col gap-2.5">
      {props.items.map((item) => (
        <ReferralHistoryRow key={String(item.recordId)} item={item} />
      ))}
    </div>
  );
};

/**
 * Renders the Referral History filter pills, loading skeletons, empty state, and record rows.
 *
 * @param props - History items, filters, loading/error flags, and filter/retry callbacks.
 * @returns Referral history body panel inside `ReferralModal`.
 */
export const ReferralHistoryPanel = (props: {
  items: ReferralHistoryItemDto[];
  filters: ReferralHistoryFiltersState;
  isLoading: boolean;
  errorMessage: string | null;
  onSelectStatus: (status: 'ALL' | ReferralRecordStatus) => void;
  onRetry: () => void;
  onDismissError?: () => void;
}) => (
  <div className="flex flex-col gap-4">
    <div className="flex flex-wrap items-center gap-2">
      {STATUS_FILTER_OPTIONS.map((option) => {
        const isActive = props.filters.status === option;
        return (
          <button
            key={option}
            type="button"
            onClick={() => {
              const parsed = ReferralHistoryStatusFilterSchema.safeParse(option);
              if (parsed.success) {
                props.onSelectStatus(parsed.data);
              }
            }}
            className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
              isActive
                ? 'bg-[#15803D] text-white'
                : 'border border-[#ECE6DA] bg-[#FCF9F2] text-[#7D828A] hover:bg-[#F3EFE6] hover:text-[#23272D]'
            }`}
          >
            {renderFilterLabel(option)}
          </button>
        );
      })}
    </div>

    <Toast
      isOpen={Boolean(props.errorMessage)}
      variant="error"
      title="Không thể tải lịch sử giới thiệu"
      message={props.errorMessage ?? ''}
      actionLabel="Tải lại"
      onActionClick={props.onRetry}
      onClose={props.onDismissError}
    />

    <ReferralHistoryListContent isLoading={props.isLoading} items={props.items} />
  </div>
);

/**
 * Renders pagination controls in the `Modal` footer when viewing Referral History.
 *
 * @param props - Pagination metadata, loading state, and page change callback.
 * @returns Pagination footer bar.
 */
export const ReferralHistoryFooter = (props: {
  meta: ReferralVoucherPaginationMetaDto;
  isLoading: boolean;
  onChangePage: (nextPage: number) => void;
}) => {
  const safeTotalPages = Math.max(1, props.meta.totalPages);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <span className="text-xs font-semibold text-[#7D828A]">
        {`Trang ${props.meta.page}/${safeTotalPages} · Tổng ${props.meta.total} lượt`}
      </span>

      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={!props.meta.hasPrev || props.isLoading}
          onClick={() => {
            props.onChangePage(Math.max(1, props.meta.page - 1));
          }}
        >
          Trang trước
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={!props.meta.hasNext || props.isLoading}
          onClick={() => {
            props.onChangePage(props.meta.page + 1);
          }}
        >
          Trang sau
        </Button>
      </div>
    </div>
  );
};
