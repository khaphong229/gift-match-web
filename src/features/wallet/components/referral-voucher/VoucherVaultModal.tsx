'use client';

/**
 * Hộp thoại Kho Voucher Cá Nhân (`VoucherVaultModal`) mở trực tiếp trên `/vi-xu?modal=voucher-vault`
 * trong `Modal` (`size="xl"`), tập hợp toàn bộ voucher đã đổi bằng Gift Coin (`WALLET_EXCHANGE`)
 * và voucher trúng thưởng Vòng quay may mắn (`LUCKY_SPIN`) kèm 4 chỉ số tổng quan, bộ lọc kênh /
 * trạng thái, tìm kiếm và màn chi tiết mở mã thật `onBack` ngay bên trong cùng hộp thoại.
 */

import { useTranslations } from 'next-intl';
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
}) => {
  const t = useTranslations('Wallet');

  return (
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
          <span className="block truncate text-xs font-bold text-[#7D828A]">
            {t('vou_vault_stat_total')}
          </span>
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
          <span className="block truncate text-xs font-bold text-[#7D828A]">
            {t('vou_vault_stat_usable')}
          </span>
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
          <span className="block truncate text-xs font-bold text-[#7D828A]">
            {t('vou_vault_stat_exchanged')}
          </span>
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
          <span className="block truncate text-xs font-bold text-[#7D828A]">
            {t('vou_vault_stat_won')}
          </span>
          <span className="mt-0.5 block text-xl leading-tight font-extrabold tracking-tight text-[#23272D] tabular-nums">
            {props.summary.rewardWonCount}
          </span>
        </div>
      </button>
    </div>
  );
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
  const t = useTranslations('Wallet');
  const isRewardWon = isRewardWonVoucher(props.item);
  const displayedCode =
    props.item.codeRevealed && props.item.code ? props.item.code : props.item.maskedCode;

  const resolveStatusLabel = (status: OwnedVoucherStatus): string => {
    if (status === 'ISSUED') {
      return t('vou_owned_status_issued');
    }
    if (status === 'REDEEMED') {
      return t('vou_owned_status_redeemed');
    }
    if (status === 'EXPIRED') {
      return t('vou_owned_status_expired');
    }
    return t('vou_owned_status_revoked');
  };

  return (
    <article className="group flex flex-col justify-between rounded-[24px] border border-[#ECE6DA] bg-white p-4.5 shadow-[0_1px_2px_rgba(28,31,38,0.06),0_4px_14px_rgba(28,31,38,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_32px_rgba(28,31,38,0.1)]">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant={resolveOwnedVoucherBadgeVariant(props.item.status)}>
              {resolveStatusLabel(props.item.status)}
            </Badge>
            <Badge
              variant={isRewardWon ? 'warning' : 'primary'}
              icon={<AppIcon name={isRewardWon ? 'sparkle' : 'coin'} size={11} />}
            >
              {isRewardWon ? t('vou_origin_reward_badge') : t('vou_origin_exchanged_badge')}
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
                ? t('vou_won_free_label')
                : t('vou_paid_coins', { coins: formatCoinAmount(props.item.costCoinPaid) })}
            </span>
            <span>
              {props.item.validUntil
                ? t('vou_valid_until', { date: formatDateTimeVi(props.item.validUntil) })
                : t('vou_no_expiry')}
            </span>
          </div>
          <span>
            {isRewardWon
              ? t('vou_won_at', { date: formatDateTimeVi(props.item.issuedAt) })
              : t('vou_issued_at', { date: formatDateTimeVi(props.item.issuedAt) })}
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
          {props.item.codeRevealed ? t('vou_view_revealed_btn') : t('vou_open_reveal_btn')}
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
  const t = useTranslations('Wallet');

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
          title={t('vou_catalog_empty_title')}
          description={t('vou_catalog_empty_desc')}
          actionLabel={t('vou_reset_filters_btn')}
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
          title={t('vou_vault_empty_won_title')}
          description={t('vou_vault_empty_won_desc')}
          actionLabel={t('vou_vault_go_spin_btn')}
          onActionClick={props.onOpenLuckySpin}
          className="py-8 shadow-none"
        />
      );
    }

    return (
      <EmptyState
        mascotVariant="coin"
        mascotSize={96}
        title={t('vou_owned_empty_title')}
        description={t('vou_owned_empty_desc')}
        actionLabel={t('vou_vault_cta_exchange')}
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
  const t = useTranslations('Wallet');
  const safeTotalPages = Math.max(1, props.meta.totalPages);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <span className="text-xs font-bold text-[#7D828A]">
        {t('vou_page_summary', {
          page: props.meta.page,
          totalPages: safeTotalPages,
          total: props.meta.total,
        })}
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
          {t('ledger_prev_page')}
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
          {t('ledger_next_page')}
        </Button>
        <Button variant="ghost" size="sm" onClick={props.onClose}>
          {t('slot_close_action')}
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
  const t = useTranslations('Wallet');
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

  const resolveChannelLabel = (option: 'ALL' | OwnedVoucherChannel): string => {
    if (option === 'WALLET_EXCHANGE') {
      return t('vou_channel_exchanged');
    }
    if (option === 'LUCKY_SPIN') {
      return t('vou_channel_reward_won');
    }
    return t('vou_channel_all');
  };

  const resolveChannelCount = (option: 'ALL' | OwnedVoucherChannel): number => {
    if (option === 'WALLET_EXCHANGE') {
      return fallbackSummary.exchangedCount;
    }
    if (option === 'LUCKY_SPIN') {
      return fallbackSummary.rewardWonCount;
    }
    return fallbackSummary.totalAll;
  };

  const resolveStatusLabel = (option: 'ALL' | OwnedVoucherStatus): string => {
    if (option === 'ALL') {
      return t('vou_owned_filter_all');
    }
    if (option === 'ISSUED') {
      return t('vou_owned_status_issued');
    }
    if (option === 'REDEEMED') {
      return t('vou_owned_status_redeemed');
    }
    if (option === 'EXPIRED') {
      return t('vou_owned_status_expired');
    }
    return t('vou_owned_status_revoked');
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
      backLabel={t('vou_back_to_bag')}
      size="xl"
      title={isDetailStep ? t('vou_detail_owned_title') : t('vou_vault_title')}
      subtitle={isDetailStep ? t('vou_detail_owned_subtitle') : t('vou_vault_subtitle')}
      headerExtra={
        <div className="hidden items-center gap-2 rounded-full border border-[#ECE6DA] bg-[#FCF9F2] px-3 py-1 sm:inline-flex">
          <span className="text-xs font-semibold text-[#7D828A]">{t('vou_balance_label')}</span>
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
                  placeholder={t('vou_owned_search_placeholder')}
                  buttonText={t('vou_search_btn')}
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
                    {resolveStatusLabel(option)}
                  </button>
                );
              })}
            </div>
          </div>

          <Toast
            isOpen={Boolean(myVouchersError)}
            variant="error"
            title={t('vou_owned_err_title')}
            message={myVouchersError ?? ''}
            actionLabel={t('ref_retry_action')}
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
