'use client';

/**
 * Hộp thoại Kho Voucher Cá Nhân (`VoucherVaultModal`) mở trực tiếp trên `/vi-xu?modal=voucher-vault`
 * trong `Modal` (`size="xl"`), tập hợp toàn bộ voucher đã đổi bằng Gift Coin (`WALLET_EXCHANGE`)
 * và voucher trúng thưởng Vòng quay may mắn (`LUCKY_SPIN`) kèm 4 chỉ số tổng quan, bộ lọc kênh /
 * trạng thái, tìm kiếm và màn chi tiết mở mã thật `onBack` ngay bên trong cùng hộp thoại.
 */

import { useEffect, useState } from 'react';
import { AppIcon, FeatureIcon } from '@/components/icons';
import { Badge, Button, CoinBadge, EmptyState, Modal, SearchInput, Toast } from '@/components/ui';
import { formatCoinAmount, formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import {
  backToVoucherList,
  clearVoucherFeedback,
  fetchMyVouchers,
  fetchRevealedVoucherCode,
  openOwnedVoucherDetail,
  setMyVouchersFilters,
  setVoucherTab,
} from '@/features/wallet/slices/referralVoucherSlice';
import type {
  MyVouchersFiltersState,
  MyVouchersQueryParams,
  MyVouchersSummaryDto,
  OwnedVoucherChannel,
  OwnedVoucherStatus,
  ReferralVoucherPaginationMetaDto,
  UserOwnedVoucherItemDto,
} from '@/features/wallet/types/referralVoucher.types';
import { isRewardWonVoucher } from '@/features/wallet/utils/voucherFormatters';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import {
  OwnedVoucherChannelFilterSchema,
  OwnedVoucherStatusFilterSchema,
} from '@/validations/ReferralValidation';
import {
  OwnedVoucherDetailStepPanel,
  resolveOwnedVoucherBadgeVariant,
} from './VoucherDetailStepPanel';

const OWNED_CHANNEL_OPTIONS: readonly ('ALL' | OwnedVoucherChannel)[] = [
  'ALL',
  'WALLET_EXCHANGE',
  'LUCKY_SPIN',
];

const OWNED_STATUS_OPTIONS: readonly ('ALL' | OwnedVoucherStatus)[] = [
  'ALL',
  'ISSUED',
  'REDEEMED',
  'EXPIRED',
  'REVOKED',
];

/**
 * Builds clean query parameters for `GET /vouchers/me` from vault filter state.
 *
 * @param filters - Active owned voucher filter state.
 * @returns Sanitized `MyVouchersQueryParams`.
 */
const buildVaultQuery = (filters: MyVouchersFiltersState): MyVouchersQueryParams => {
  const query: MyVouchersQueryParams = {
    page: filters.page,
    limit: filters.limit,
  };
  if (filters.status !== 'ALL') {
    query.status = filters.status;
  }
  if (filters.channel !== 'ALL') {
    query.channel = filters.channel;
  }
  const trimmedSearch = filters.search.trim();
  if (trimmedSearch.length > 0) {
    query.search = trimmedSearch;
  }
  return query;
};

/**
 * Renders the 4 interactive KPI summary cards inside `VoucherVaultModal`.
 *
 * @param props - Aggregated vault counts, active filter values, and quick filter callbacks.
 * @returns Responsive 4-card summary strip.
 */
const VaultSummaryCardsStrip = (props: {
  summary: MyVouchersSummaryDto;
  activeChannel: 'ALL' | OwnedVoucherChannel;
  activeStatus: 'ALL' | OwnedVoucherStatus;
  onSelectChannel: (channel: 'ALL' | OwnedVoucherChannel) => void;
  onSelectUsableOnly: () => void;
}) => (
  <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
    <button
      type="button"
      onClick={() => {
        props.onSelectChannel('ALL');
      }}
      className={`flex cursor-pointer items-center gap-3 rounded-[20px] border p-3.5 text-left transition-all duration-200 ${
        props.activeChannel === 'ALL' && props.activeStatus === 'ALL'
          ? 'border-[#EF6B5B] bg-[#FDE8E1]/60 shadow-[0_4px_14px_rgba(14,124,107,0.1)]'
          : 'border-[#ECE6DA] bg-white shadow-xs hover:-translate-y-0.5 hover:border-[#EF6B5B]/45'
      }`}
    >
      <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FDE8E1] text-[#EF6B5B]">
        <AppIcon name="gift" size={20} />
      </span>
      <div className="min-w-0">
        <span className="block truncate text-xs font-bold text-[#7D828A]">Tổng voucher</span>
        <span className="mt-0.5 block text-xl leading-tight font-extrabold tracking-tight text-[#23272D] tabular-nums">
          {props.summary.totalAll}
        </span>
      </div>
    </button>

    <button
      type="button"
      onClick={props.onSelectUsableOnly}
      className={`flex cursor-pointer items-center gap-3 rounded-[20px] border p-3.5 text-left transition-all duration-200 ${
        props.activeStatus === 'ISSUED'
          ? 'border-[#15803D] bg-[#ECFDF5]/80 shadow-[0_4px_14px_rgba(46,107,69,0.1)]'
          : 'border-[#ECE6DA] bg-white shadow-xs hover:-translate-y-0.5 hover:border-[#15803D]/45'
      }`}
    >
      <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#ECFDF5] text-[#15803D]">
        <AppIcon name="check" size={20} />
      </span>
      <div className="min-w-0">
        <span className="block truncate text-xs font-bold text-[#7D828A]">Sẵn sàng dùng</span>
        <span className="mt-0.5 block text-xl leading-tight font-extrabold tracking-tight text-[#15803D] tabular-nums">
          {props.summary.usableCount}
        </span>
      </div>
    </button>

    <button
      type="button"
      onClick={() => {
        props.onSelectChannel('WALLET_EXCHANGE');
      }}
      className={`flex cursor-pointer items-center gap-3 rounded-[20px] border p-3.5 text-left transition-all duration-200 ${
        props.activeChannel === 'WALLET_EXCHANGE'
          ? 'border-[#F2B544] bg-[#FDF3D8]/75 shadow-[0_4px_14px_rgba(242,181,68,0.16)]'
          : 'border-[#ECE6DA] bg-white shadow-xs hover:-translate-y-0.5 hover:border-[#F2B544]/70'
      }`}
    >
      <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FDF3D8] text-[#7A5300]">
        <AppIcon name="coin" size={20} />
      </span>
      <div className="min-w-0">
        <span className="block truncate text-xs font-bold text-[#7D828A]">Đã đổi bằng xu</span>
        <span className="mt-0.5 block text-xl leading-tight font-extrabold tracking-tight text-[#23272D] tabular-nums">
          {props.summary.exchangedCount}
        </span>
      </div>
    </button>

    <button
      type="button"
      onClick={() => {
        props.onSelectChannel('LUCKY_SPIN');
      }}
      className={`flex cursor-pointer items-center gap-3 rounded-[20px] border p-3.5 text-left transition-all duration-200 ${
        props.activeChannel === 'LUCKY_SPIN'
          ? 'border-[#EF6B5B] bg-[#FDE8E1]/75 shadow-[0_4px_14px_rgba(239,107,91,0.12)]'
          : 'border-[#ECE6DA] bg-white shadow-xs hover:-translate-y-0.5 hover:border-[#EF6B5B]/45'
      }`}
    >
      <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FDE8E1] text-[#D95D4C]">
        <AppIcon name="sparkle" size={20} />
      </span>
      <div className="min-w-0">
        <span className="block truncate text-xs font-bold text-[#7D828A]">Trúng thưởng</span>
        <span className="mt-0.5 block text-xl leading-tight font-extrabold tracking-tight text-[#23272D] tabular-nums">
          {props.summary.rewardWonCount}
        </span>
      </div>
    </button>
  </div>
);

/**
 * Maps an owned voucher status or filter option to its Vietnamese label.
 *
 * @param option - Owned voucher status or `ALL`.
 * @returns Vietnamese status label.
 */
const resolveOwnedVoucherStatusLabel = (option: 'ALL' | OwnedVoucherStatus): string => {
  if (option === 'ALL') {
    return 'Tất cả';
  }
  if (option === 'ISSUED') {
    return 'Chưa dùng';
  }
  if (option === 'REDEEMED') {
    return 'Đã dùng';
  }
  if (option === 'EXPIRED') {
    return 'Hết hạn';
  }
  return 'Đã thu hồi';
};

/**
 * Maps an owned voucher acquisition channel option to its Vietnamese label.
 *
 * @param option - Owned voucher channel or `ALL`.
 * @returns Vietnamese channel label.
 */
const resolveChannelLabel = (option: 'ALL' | OwnedVoucherChannel): string => {
  if (option === 'WALLET_EXCHANGE') {
    return 'Đã đổi bằng xu';
  }
  if (option === 'LUCKY_SPIN') {
    return 'Trúng thưởng';
  }
  return 'Tất cả voucher';
};

/**
 * Renders a single owned voucher ticket card inside `VoucherVaultModal`.
 *
 * @param props - Owned voucher item and selection callback.
 * @returns Interactive owned voucher card.
 */
const VaultModalTicketCard = (props: {
  item: UserOwnedVoucherItemDto;
  onSelect: (userVoucherId: string) => void;
}) => {
  const isRewardWon = isRewardWonVoucher(props.item);
  const displayedCode =
    props.item.codeRevealed && props.item.code ? props.item.code : props.item.maskedCode;

  return (
    <article className="group flex flex-col justify-between rounded-[24px] border border-[#ECE6DA] bg-white p-4.5 shadow-[0_1px_2px_rgba(28,31,38,0.06),0_4px_14px_rgba(28,31,38,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_32px_rgba(28,31,38,0.1)]">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant={resolveOwnedVoucherBadgeVariant(props.item.status)}>
              {resolveOwnedVoucherStatusLabel(props.item.status)}
            </Badge>
            <Badge
              variant={isRewardWon ? 'warning' : 'primary'}
              icon={<AppIcon name={isRewardWon ? 'sparkle' : 'coin'} size={11} />}
            >
              {isRewardWon ? 'Trúng thưởng' : 'Đổi bằng xu'}
            </Badge>
          </div>

          {props.item.partnerName && (
            <Badge variant="tag" icon={<AppIcon name="tag" size={11} />}>
              {props.item.partnerName}
            </Badge>
          )}
        </div>

        <div className="mt-3.5 flex items-start gap-3">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
              isRewardWon ? 'bg-[#FDF3D8]' : 'bg-[#FDE8E1]'
            }`}
          >
            <FeatureIcon name={isRewardWon ? 'lucky-spin' : 'gift-card'} size={26} />
          </div>

          <div className="min-w-0 flex-1">
            <h3 className="line-clamp-2 text-base leading-snug font-extrabold text-[#23272D]">
              {props.item.title}
            </h3>
            {props.item.benefit && (
              <p className="mt-1 line-clamp-1 text-xs font-bold text-[#EF6B5B]">
                {props.item.benefit}
              </p>
            )}
          </div>
        </div>

        <div className="mt-3.5 flex items-center justify-between gap-2 rounded-2xl border border-dashed border-[#ECE6DA] bg-[#FCF9F2] px-3.5 py-2.5">
          <span className="truncate font-mono text-sm font-extrabold tracking-widest text-[#23272D]">
            {displayedCode}
          </span>
          <AppIcon
            name={props.item.codeRevealed ? 'check' : 'eye'}
            size={15}
            className={
              props.item.codeRevealed ? 'shrink-0 text-[#EF6B5B]' : 'shrink-0 text-[#7D828A]'
            }
          />
        </div>

        <div className="mt-3 flex flex-col gap-1 text-xs font-medium text-[#7D828A]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-bold text-[#23272D]">
              {isRewardWon
                ? 'Trúng thưởng · Miễn phí'
                : `Đã đổi ${formatCoinAmount(props.item.costCoinPaid)} xu`}
            </span>
            <span>
              {props.item.validUntil
                ? `HSD: ${formatDateTimeVi(props.item.validUntil)}`
                : 'Không giới hạn ngày hết hạn'}
            </span>
          </div>
          <span>
            {isRewardWon
              ? `Nhận thưởng lúc ${formatDateTimeVi(props.item.issuedAt)}`
              : `Đổi lúc ${formatDateTimeVi(props.item.issuedAt)}`}
          </span>
        </div>
      </div>

      <div className="mt-4 border-t border-[#F3EFE6] pt-3.5">
        <Button
          variant={props.item.status === 'ISSUED' ? 'primary' : 'secondary'}
          size="sm"
          fullWidth
          leftIcon={<AppIcon name="eye" size={15} />}
          onClick={() => {
            props.onSelect(props.item.userVoucherId);
          }}
        >
          {props.item.codeRevealed ? 'Xem mã đã mở' : 'Xem & hiện mã thật'}
        </Button>
      </div>
    </article>
  );
};

/**
 * Renders the owned voucher grid, loading skeletons, or contextual empty state inside `VoucherVaultModal`.
 *
 * @param props - Loading flag, owned items, active filters, and action handlers.
 * @returns Owned vouchers grid or state placeholder.
 */
const VaultModalGridContent = (props: {
  isLoading: boolean;
  items: UserOwnedVoucherItemDto[];
  filters: MyVouchersFiltersState;
  onSelectVoucher: (userVoucherId: string) => void;
  onResetFilters: () => void;
  onOpenVoucherExchange: () => void;
  onOpenLuckySpin: () => void;
}) => {
  if (props.isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2" aria-busy="true">
        {[1, 2, 3, 4].map((id) => (
          <div
            key={id}
            className="h-56 animate-pulse rounded-[24px] border border-[#ECE6DA] bg-[#FCF9F2]"
          />
        ))}
      </div>
    );
  }

  if (props.items.length === 0) {
    const hasSearchOrStatus =
      props.filters.search.trim().length > 0 || props.filters.status !== 'ALL';

    if (hasSearchOrStatus) {
      return (
        <EmptyState
          mascotVariant="empty"
          mascotSize={96}
          title="Không tìm thấy voucher phù hợp"
          description="Thử thay đổi từ khóa tìm kiếm hoặc nới lỏng bộ lọc đối tác và số xu."
          actionLabel="Đặt lại bộ lọc"
          onActionClick={props.onResetFilters}
          className="py-8 shadow-none"
        />
      );
    }

    if (props.filters.channel === 'LUCKY_SPIN') {
      return (
        <EmptyState
          mascotVariant="happy"
          mascotSize={96}
          title="Chưa có voucher trúng thưởng"
          description="Hãy tham gia Vòng quay may mắn mỗi ngày để rinh thêm voucher ưu đãi miễn phí nhé."
          actionLabel="Quay Vòng quay may mắn"
          onActionClick={props.onOpenLuckySpin}
          className="py-8 shadow-none"
        />
      );
    }

    return (
      <EmptyState
        mascotVariant="coin"
        mascotSize={96}
        title="Túi voucher đang trống"
        description="Bạn chưa có voucher nào ở mục này. Khám phá kho đổi quà để săn ưu đãi ngay nhé!"
        actionLabel="Đổi voucher bằng xu"
        onActionClick={props.onOpenVoucherExchange}
        className="py-8 shadow-none"
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {props.items.map((item) => (
        <VaultModalTicketCard
          key={item.userVoucherId}
          item={item}
          onSelect={props.onSelectVoucher}
        />
      ))}
    </div>
  );
};

/**
 * Renders pagination and close controls in the `VoucherVaultModal` footer.
 *
 * @param props - Pagination metadata, loading flag, page change handler, and modal close callback.
 * @returns Modal footer bar.
 */
const VaultPaginationFooter = (props: {
  meta: ReferralVoucherPaginationMetaDto;
  isLoading: boolean;
  onChangePage: (nextPage: number) => void;
  onClose: () => void;
}) => {
  const safeTotalPages = Math.max(1, props.meta.totalPages);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <span className="text-xs font-bold text-[#7D828A]">
        {`Trang ${props.meta.page}/${safeTotalPages} · Tổng ${props.meta.total} voucher`}
      </span>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={!props.meta.hasPrev || props.isLoading}
          leftIcon={<AppIcon name="chevron-left" size={15} />}
          onClick={() => {
            props.onChangePage(Math.max(1, props.meta.page - 1));
          }}
        >
          Trang trước
        </Button>
        <Button
          variant="secondary"
          size="sm"
          disabled={!props.meta.hasNext || props.isLoading}
          rightIcon={<AppIcon name="chevron-right" size={15} />}
          onClick={() => {
            props.onChangePage(props.meta.page + 1);
          }}
        >
          Trang sau
        </Button>
        <Button variant="ghost" size="sm" onClick={props.onClose}>
          Quay lại Ví Gift Coin
        </Button>
      </div>
    </div>
  );
};

/**
 * Renders the Personal Voucher Vault popup (`VoucherVaultModal`) on `/vi-xu?modal=voucher-vault`.
 *
 * @param props - Visibility, available balance, optional initial source filter, cross-modal navigation handlers, and close callback.
 * @returns Controlled `Modal` (`size="xl"`) listing all owned vouchers with inline `onBack` code reveal.
 */
export const VoucherVaultModal = (props: {
  isOpen: boolean;
  availableCoin: number;
  initialSource?: string | null;
  onOpenVoucherExchange: () => void;
  onOpenLuckySpin: () => void;
  onClose: () => void;
}) => {
  const dispatch = useAppDispatch();

  const voucherStep = useAppSelector((state) => state.referralVoucher.voucherStep);
  const myVoucherItems = useAppSelector((state) => state.referralVoucher.myVoucherItems);
  const myVouchersMeta = useAppSelector((state) => state.referralVoucher.myVouchersMeta);
  const myVouchersSummary = useAppSelector((state) => state.referralVoucher.myVouchersSummary);
  const myVouchersFilters = useAppSelector((state) => state.referralVoucher.myVouchersFilters);
  const myVouchersStatus = useAppSelector((state) => state.referralVoucher.myVouchersStatus);
  const myVouchersError = useAppSelector((state) => state.referralVoucher.myVouchersError);
  const revealingUserVoucherId = useAppSelector(
    (state) => state.referralVoucher.revealingUserVoucherId,
  );
  const revealError = useAppSelector((state) => state.referralVoucher.revealError);

  const [searchDraft, setSearchDraft] = useState(myVouchersFilters.search);

  useEffect(() => {
    if (!props.isOpen) {
      return;
    }

    dispatch(setVoucherTab('my-vouchers'));
    dispatch(backToVoucherList());
    dispatch(clearVoucherFeedback());

    const rawSource = props.initialSource?.trim().toUpperCase();
    const parsedSource = OwnedVoucherChannelFilterSchema.safeParse(rawSource);
    dispatch(
      setMyVouchersFilters({
        channel: parsedSource.success ? parsedSource.data : 'ALL',
        status: 'ALL',
        page: 1,
      }),
    );
  }, [dispatch, props.initialSource, props.isOpen]);

  useEffect(() => {
    if (!props.isOpen) {
      return;
    }

    void dispatch(fetchMyVouchers(buildVaultQuery(myVouchersFilters)));
  }, [dispatch, myVouchersFilters, props.isOpen]);

  const fallbackSummary: MyVouchersSummaryDto = myVouchersSummary ?? {
    totalAll: myVouchersMeta.total,
    exchangedCount: myVoucherItems.filter((item) => !isRewardWonVoucher(item)).length,
    rewardWonCount: myVoucherItems.filter((item) => isRewardWonVoucher(item)).length,
    usableCount: myVoucherItems.filter((item) => item.status === 'ISSUED').length,
    usedCount: myVoucherItems.filter((item) => item.status === 'REDEEMED').length,
    expiredCount: myVoucherItems.filter((item) => item.status === 'EXPIRED').length,
  };

  const selectedOwnedVoucher =
    voucherStep.mode === 'owned-detail'
      ? (myVoucherItems.find((item) => item.userVoucherId === voucherStep.userVoucherId) ?? null)
      : null;

  const isDetailStep = selectedOwnedVoucher !== null;

  const resolveChannelCount = (option: 'ALL' | OwnedVoucherChannel): number => {
    if (option === 'WALLET_EXCHANGE') {
      return fallbackSummary.exchangedCount;
    }
    if (option === 'LUCKY_SPIN') {
      return fallbackSummary.rewardWonCount;
    }
    return fallbackSummary.totalAll;
  };

  const handleResetFilters = () => {
    setSearchDraft('');
    dispatch(
      setMyVouchersFilters({
        page: 1,
        channel: 'ALL',
        status: 'ALL',
        search: '',
      }),
    );
  };

  return (
    <Modal
      isOpen={props.isOpen}
      onClose={props.onClose}
      onBack={
        isDetailStep
          ? () => {
              dispatch(backToVoucherList());
            }
          : undefined
      }
      backLabel="Voucher của tôi"
      size="xl"
      title={isDetailStep ? 'Chi tiết voucher của tôi' : 'Kho voucher của bạn'}
      subtitle={
        isDetailStep
          ? 'Mã voucher được che mặc định để bảo mật tài khoản của bạn.'
          : 'Tập hợp tất cả voucher đã đổi bằng Gift Coin và voucher trúng thưởng từ Vòng quay may mắn.'
      }
      headerExtra={
        <div className="hidden items-center gap-2 rounded-full border border-[#ECE6DA] bg-[#FCF9F2] px-3 py-1 sm:inline-flex">
          <span className="text-xs font-semibold text-[#7D828A]">Khả dụng</span>
          <CoinBadge amount={props.availableCoin} size="sm" />
        </div>
      }
      footer={
        isDetailStep ? null : (
          <VaultPaginationFooter
            meta={myVouchersMeta}
            isLoading={myVouchersStatus === 'loading'}
            onChangePage={(page) => {
              dispatch(setMyVouchersFilters({ page }));
            }}
            onClose={props.onClose}
          />
        )
      }
    >
      {isDetailStep && selectedOwnedVoucher ? (
        <OwnedVoucherDetailStepPanel
          ownedVoucher={selectedOwnedVoucher}
          revealingUserVoucherId={revealingUserVoucherId}
          revealError={revealError}
          onRevealCode={(params) => {
            void dispatch(fetchRevealedVoucherCode(params));
          }}
          onDismissError={() => {
            dispatch(clearVoucherFeedback());
          }}
        />
      ) : (
        <div className="flex flex-col gap-5">
          <VaultSummaryCardsStrip
            summary={fallbackSummary}
            activeChannel={myVouchersFilters.channel}
            activeStatus={myVouchersFilters.status}
            onSelectChannel={(channel) => {
              dispatch(setMyVouchersFilters({ channel, status: 'ALL', page: 1 }));
            }}
            onSelectUsableOnly={() => {
              dispatch(setMyVouchersFilters({ channel: 'ALL', status: 'ISSUED', page: 1 }));
            }}
          />

          <div className="flex flex-col gap-3.5 rounded-[24px] border border-[#ECE6DA] bg-[#FCF9F2]/75 p-4">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="inline-flex flex-wrap items-center gap-1 rounded-full border border-[#ECE6DA] bg-white p-1">
                {OWNED_CHANNEL_OPTIONS.map((option) => {
                  const isActive = myVouchersFilters.channel === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => {
                        const parsed = OwnedVoucherChannelFilterSchema.safeParse(option);
                        if (parsed.success) {
                          dispatch(setMyVouchersFilters({ channel: parsed.data }));
                        }
                      }}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors sm:text-sm ${
                        isActive
                          ? 'bg-[#FCF9F2] text-[#23272D] shadow-xs'
                          : 'text-[#7D828A] hover:text-[#23272D]'
                      }`}
                    >
                      <span>{resolveChannelLabel(option)}</span>
                      <span
                        className={`rounded-full px-2 py-0.5 text-[11px] font-extrabold tabular-nums ${
                          isActive ? 'bg-[#FDE8E1] text-[#EF6B5B]' : 'bg-[#F3EFE6] text-[#7D828A]'
                        }`}
                      >
                        {resolveChannelCount(option)}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="w-full lg:max-w-md">
                <SearchInput
                  variant="full"
                  value={searchDraft}
                  placeholder="Tìm theo tên voucher, thương hiệu hoặc 4 số cuối mã..."
                  buttonText="Tìm"
                  onChange={(e) => {
                    setSearchDraft(e.target.value);
                  }}
                  onSubmit={() => {
                    dispatch(setMyVouchersFilters({ search: searchDraft.trim() }));
                  }}
                  className="h-12.5! border-[#ECE6DA]! bg-white! shadow-none! transition-colors focus-within:border-[#EF6B5B]!"
                  inputClassName="text-sm!"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 border-t border-[#ECE6DA] pt-3">
              {OWNED_STATUS_OPTIONS.map((option) => {
                const isActive = myVouchersFilters.status === option;
                return (
                  <button
                    key={option}
                    type="button"
                    onClick={() => {
                      const parsed = OwnedVoucherStatusFilterSchema.safeParse(option);
                      if (parsed.success) {
                        dispatch(setMyVouchersFilters({ status: parsed.data }));
                      }
                    }}
                    className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                      isActive
                        ? 'bg-[#EF6B5B] text-white shadow-xs'
                        : 'border border-[#ECE6DA] bg-white text-[#7D828A] hover:bg-[#F3EFE6] hover:text-[#23272D]'
                    }`}
                  >
                    {resolveOwnedVoucherStatusLabel(option)}
                  </button>
                );
              })}
            </div>
          </div>

          <Toast
            isOpen={Boolean(myVouchersError)}
            variant="error"
            title="Không thể tải túi voucher"
            message={myVouchersError ?? ''}
            actionLabel="Tải lại"
            onActionClick={() => {
              void dispatch(fetchMyVouchers(buildVaultQuery(myVouchersFilters)));
            }}
            onClose={() => {
              dispatch(clearVoucherFeedback());
            }}
          />

          <VaultModalGridContent
            isLoading={myVouchersStatus === 'loading'}
            items={myVoucherItems}
            filters={myVouchersFilters}
            onSelectVoucher={(userVoucherId) => {
              dispatch(clearVoucherFeedback());
              dispatch(openOwnedVoucherDetail(userVoucherId));
            }}
            onResetFilters={handleResetFilters}
            onOpenVoucherExchange={props.onOpenVoucherExchange}
            onOpenLuckySpin={props.onOpenLuckySpin}
          />
        </div>
      )}
    </Modal>
  );
};
