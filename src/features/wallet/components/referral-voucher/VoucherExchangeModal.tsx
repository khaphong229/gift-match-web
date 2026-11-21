'use client';

/**
 * Popup Kho Đổi Quà Voucher + Túi Voucher Của Tôi (`VoucherExchangeModal`) mở trực tiếp
 * trên `/vi-xu?modal=vouchers` trong `Modal` (`size="xl"`), gồm 2 Tab chính (`GET /vouchers`
 * và `GET /vouchers/me`), tìm kiếm `SearchInput`, lọc nguồn đối tác, và chuyển bước chi tiết /
 * xác nhận đổi xu / hiện mã thật ngay bên trong cùng `Modal` qua `onBack`.
 */

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { AppIcon, FeatureIcon } from '@/components/icons';
import {
  Badge,
  Button,
  CoinBadge,
  EmptyState,
  InlineAlert,
  Modal,
  SearchInput,
} from '@/components/ui';
import { formatCoinAmount, formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import {
  backToVoucherList,
  clearVoucherFeedback,
  executeRedeemVoucher,
  fetchMyVouchers,
  fetchPublicVouchers,
  fetchRevealedVoucherCode,
  openCatalogVoucherDetail,
  openOwnedVoucherDetail,
  setCatalogFilters,
  setMyVouchersFilters,
  setVoucherTab,
} from '@/features/wallet/slices/referralVoucherSlice';
import { fetchWalletOverview } from '@/features/wallet/slices/walletSlice';
import type {
  MyVouchersFiltersState,
  MyVouchersQueryParams,
  OwnedVoucherStatus,
  PublicVoucherItemDto,
  PublicVouchersQueryParams,
  ReferralVoucherPaginationMetaDto,
  UserOwnedVoucherItemDto,
  VoucherCatalogFiltersState,
  VoucherModalTab,
  VoucherSourceType,
} from '@/features/wallet/types/referralVoucher.types';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import {
  OwnedVoucherStatusFilterSchema,
  VoucherSourceFilterSchema,
} from '@/validations/ReferralValidation';
import {
  CatalogRedeemStepPanel,
  OwnedVoucherDetailStepPanel,
  resolveOwnedVoucherBadgeVariant,
} from './VoucherDetailStepPanel';

const SOURCE_FILTER_OPTIONS: readonly ('ALL' | VoucherSourceType)[] = [
  'ALL',
  'INTERNAL',
  'THIRD_PARTY',
];

const OWNED_STATUS_OPTIONS: readonly ('ALL' | OwnedVoucherStatus)[] = [
  'ALL',
  'ISSUED',
  'REDEEMED',
  'EXPIRED',
  'REVOKED',
];

/**
 * Builds query parameters for `GET /vouchers` from filter state and available balance.
 *
 * @param filters - Active catalog filter state.
 * @param availableCoin - Current available Gift Coin balance.
 * @returns Sanitized `PublicVouchersQueryParams`.
 */
const buildCatalogQuery = (
  filters: VoucherCatalogFiltersState,
  availableCoin: number,
): PublicVouchersQueryParams => {
  const query: PublicVouchersQueryParams = {
    page: filters.page,
    limit: filters.limit,
    includeOutOfStock: filters.includeOutOfStock,
  };

  if (filters.sourceType === 'INTERNAL' || filters.sourceType === 'THIRD_PARTY') {
    query.sourceType = filters.sourceType;
  }
  if (filters.affordableOnly) {
    query.maxCostCoin = availableCoin;
  }
  const trimmedSearch = filters.search.trim();
  if (trimmedSearch.length > 0) {
    query.search = trimmedSearch;
  }
  return query;
};

/**
 * Builds query parameters for `GET /vouchers/me` from owned filter state.
 *
 * @param filters - Active My Vouchers filter state.
 * @returns Sanitized `MyVouchersQueryParams`.
 */
const buildMyVouchersQuery = (filters: MyVouchersFiltersState): MyVouchersQueryParams => {
  if (filters.status === 'ALL') {
    return { page: filters.page, limit: filters.limit };
  }
  return { page: filters.page, limit: filters.limit, status: filters.status };
};

/**
 * Renders a single public catalog voucher card in the 2-column catalog grid.
 *
 * @param props - Catalog voucher DTO and inspect click handler.
 * @returns Interactive catalog voucher card.
 */
const CatalogVoucherCard = (props: {
  item: PublicVoucherItemDto;
  onSelect: (voucherId: string) => void;
}) => {
  const t = useTranslations('Wallet');
  const { item } = props;
  const targetId = item.voucherId || item.id;

  const defaultPartner =
    item.sourceType === 'INTERNAL' ? t('vou_partner_giftmatch') : t('vou_source_partner');
  const partnerLabel = item.partnerName ?? defaultPartner;
  const outOfStock = !item.inStock || item.availableQuantity <= 0;

  return (
    <div className="flex flex-col justify-between rounded-3xl border border-[#E2DED6] bg-white p-4.5 transition-shadow hover:shadow-[0_10px_26px_rgba(28,31,38,0.08)]">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#FBF0D9]">
              <FeatureIcon name="gift-card" size={26} />
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="tag" icon={<AppIcon name="tag" size={11} />}>
                {partnerLabel}
              </Badge>
              <Badge variant={outOfStock ? 'error' : 'success'}>
                {outOfStock
                  ? t('vou_out_of_stock_badge')
                  : t('vou_stock_left', { count: item.availableQuantity })}
              </Badge>
            </div>
          </div>

          <CoinBadge amount={item.costCoin} size="sm" />
        </div>

        <h4 className="mt-3 line-clamp-2 font-serif text-base font-bold text-[#1C1F26]">
          {item.title}
        </h4>

        {item.benefit && (
          <p className="mt-1 line-clamp-1 text-xs font-semibold text-[#1D5E43]">{item.benefit}</p>
        )}

        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-medium text-[#5B6170]">
          <span>
            {item.validUntil
              ? t('vou_valid_until', { date: formatDateTimeVi(item.validUntil) })
              : t('vou_no_expiry')}
          </span>
          {typeof item.remainingQuotaForMe === 'number' && (
            <span>
              ·{' '}
              {t('vou_quota_left', {
                remaining: item.remainingQuotaForMe,
                max: item.maxPerUser,
              })}
            </span>
          )}
        </div>
      </div>

      <div className="mt-4 border-t border-[#EFECE6] pt-3.5">
        <Button
          variant={outOfStock ? 'outline' : 'primary'}
          size="sm"
          fullWidth
          leftIcon={<AppIcon name="gift" size={15} />}
          onClick={() => {
            props.onSelect(targetId);
          }}
        >
          {outOfStock ? t('vou_card_view_detail_btn') : t('vou_card_inspect_btn')}
        </Button>
      </div>
    </div>
  );
};

/**
 * Renders a single owned voucher card in the My Vouchers tab (`maskedCode` by default).
 *
 * @param props - Owned voucher DTO and detail/reveal click handler.
 * @returns Owned voucher card displaying masked or revealed code.
 */
const OwnedVoucherCard = (props: {
  item: UserOwnedVoucherItemDto;
  onSelect: (userVoucherId: string) => void;
}) => {
  const t = useTranslations('Wallet');
  const { item } = props;
  const displayedCode = item.codeRevealed && item.code ? item.code : item.maskedCode;

  const resolveStatusText = (status: OwnedVoucherStatus): string => {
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
    <div className="flex flex-col justify-between rounded-3xl border border-[#E2DED6] bg-white p-4.5 transition-shadow hover:shadow-[0_10px_26px_rgba(28,31,38,0.08)]">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Badge variant={resolveOwnedVoucherBadgeVariant(item.status)}>
            {resolveStatusText(item.status)}
          </Badge>
          <span className="text-xs font-semibold text-[#5B6170]">
            {t('vou_paid_coins', { coins: formatCoinAmount(item.costCoinPaid) })}
          </span>
        </div>

        <h4 className="mt-2.5 line-clamp-2 font-serif text-base font-bold text-[#1C1F26]">
          {item.title}
        </h4>

        <div className="mt-3 flex items-center justify-between rounded-xl border border-dashed border-[#C7C2B8] bg-[#FAF8F4] px-3 py-2">
          <span className="font-mono text-sm font-extrabold tracking-wider text-[#1C1F26]">
            {displayedCode}
          </span>
          <AppIcon
            name={item.codeRevealed ? 'check' : 'eye'}
            size={15}
            className="text-[#5B6170]"
          />
        </div>

        <p className="mt-2.5 text-xs font-medium text-[#5B6170]">
          {t('vou_issued_at', { date: formatDateTimeVi(item.issuedAt) })}
        </p>
      </div>

      <div className="mt-4 border-t border-[#EFECE6] pt-3.5">
        <Button
          variant="secondary"
          size="sm"
          fullWidth
          leftIcon={<AppIcon name="eye" size={15} />}
          onClick={() => {
            props.onSelect(item.userVoucherId);
          }}
        >
          {item.codeRevealed ? t('vou_view_revealed_btn') : t('vou_open_reveal_btn')}
        </Button>
      </div>
    </div>
  );
};

/**
 * Renders the catalog grid, loading skeletons, or empty state.
 *
 * @param props - Loading state, catalog items, and selection/reset handlers.
 * @returns Catalog list body JSX.
 */
const CatalogGridContent = (props: {
  isLoading: boolean;
  items: PublicVoucherItemDto[];
  onResetFilters: () => void;
  onSelectVoucher: (voucherId: string) => void;
}) => {
  const t = useTranslations('Wallet');

  if (props.isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2" aria-busy="true">
        {[1, 2, 3, 4].map((skeletonId) => (
          <div
            key={skeletonId}
            className="h-48 animate-pulse rounded-3xl border border-[#E2DED6] bg-[#EFECE6]"
          />
        ))}
      </div>
    );
  }

  if (props.items.length === 0) {
    return (
      <EmptyState
        mascotVariant="empty"
        mascotSize={88}
        title={t('vou_catalog_empty_title')}
        description={t('vou_catalog_empty_desc')}
        actionLabel={t('vou_reset_filters_btn')}
        onActionClick={props.onResetFilters}
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {props.items.map((item) => (
        <CatalogVoucherCard
          key={item.voucherId || item.id}
          item={item}
          onSelect={props.onSelectVoucher}
        />
      ))}
    </div>
  );
};

/**
 * Renders the public Voucher Catalog tab (`SearchInput`, partner source pills, toggles, and grid).
 *
 * @param props - Catalog items, filters, loading/error flags, and filter callbacks.
 * @returns Catalog tab body content.
 */
const VoucherCatalogTabPanel = (props: {
  items: PublicVoucherItemDto[];
  filters: VoucherCatalogFiltersState;
  isLoading: boolean;
  errorMessage: string | null;
  onUpdateFilters: (updates: Partial<VoucherCatalogFiltersState>) => void;
  onSelectVoucher: (voucherId: string) => void;
  onRetry: () => void;
}) => {
  const t = useTranslations('Wallet');
  const [searchDraft, setSearchDraft] = useState(props.filters.search);

  const renderSourceLabel = (option: 'ALL' | VoucherSourceType) => {
    if (option === 'ALL') {
      return t('vou_source_all');
    }
    if (option === 'INTERNAL') {
      return t('vou_source_internal');
    }
    return t('vou_source_partner');
  };

  const handleResetFilters = () => {
    setSearchDraft('');
    props.onUpdateFilters({
      page: 1,
      sourceType: 'ALL',
      search: '',
      affordableOnly: false,
      includeOutOfStock: true,
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <SearchInput
        variant="full"
        value={searchDraft}
        placeholder={t('vou_search_placeholder')}
        buttonText={t('vou_search_btn')}
        onChange={(e) => {
          setSearchDraft(e.target.value);
        }}
        onSubmit={() => {
          props.onUpdateFilters({ search: searchDraft.trim() });
        }}
        className="!h-12 !shadow-none"
      />

      <div className="flex flex-wrap items-center justify-between gap-2.5">
        <div className="flex flex-wrap items-center gap-2">
          {SOURCE_FILTER_OPTIONS.map((option) => {
            const isActive = props.filters.sourceType === option;
            return (
              <button
                key={option}
                type="button"
                onClick={() => {
                  const parsed = VoucherSourceFilterSchema.safeParse(option);
                  if (parsed.success) {
                    props.onUpdateFilters({ sourceType: parsed.data });
                  }
                }}
                className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                  isActive
                    ? 'bg-[#1C1F26] text-white'
                    : 'border border-[#E2DED6] bg-[#F7F5F0] text-[#5B6170] hover:bg-[#EFECE6]'
                }`}
              >
                {renderSourceLabel(option)}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              props.onUpdateFilters({ affordableOnly: !props.filters.affordableOnly });
            }}
            className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${
              props.filters.affordableOnly
                ? 'bg-[#FBF0D9] text-[#9A6B12] ring-1 ring-[#F2B544]'
                : 'border border-[#E2DED6] bg-white text-[#5B6170] hover:bg-[#F7F5F0]'
            }`}
          >
            {t('vou_filter_affordable')}
          </button>

          <button
            type="button"
            onClick={() => {
              props.onUpdateFilters({ includeOutOfStock: !props.filters.includeOutOfStock });
            }}
            className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${
              props.filters.includeOutOfStock
                ? 'bg-[#DDEFE5] text-[#1D5E43]'
                : 'border border-[#E2DED6] bg-white text-[#5B6170] hover:bg-[#F7F5F0]'
            }`}
          >
            {t('vou_filter_include_out_of_stock')}
          </button>
        </div>
      </div>

      {props.errorMessage && (
        <InlineAlert
          variant="error"
          title={t('vou_catalog_err_title')}
          message={props.errorMessage}
          actionLabel={t('ref_retry_action')}
          onActionClick={props.onRetry}
        />
      )}

      <CatalogGridContent
        isLoading={props.isLoading}
        items={props.items}
        onResetFilters={handleResetFilters}
        onSelectVoucher={props.onSelectVoucher}
      />
    </div>
  );
};

/**
 * Renders the owned voucher grid, loading skeletons, or empty state.
 *
 * @param props - Loading flag, owned items, and selection/browse callbacks.
 * @returns Owned vouchers grid JSX.
 */
const OwnedVouchersGridContent = (props: {
  isLoading: boolean;
  items: UserOwnedVoucherItemDto[];
  onBrowseCatalog: () => void;
  onSelectOwnedVoucher: (userVoucherId: string) => void;
}) => {
  const t = useTranslations('Wallet');

  if (props.isLoading) {
    return (
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2" aria-busy="true">
        {[1, 2, 3, 4].map((skeletonId) => (
          <div
            key={skeletonId}
            className="h-44 animate-pulse rounded-3xl border border-[#E2DED6] bg-[#EFECE6]"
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
        title={t('vou_owned_empty_title')}
        description={t('vou_owned_empty_desc')}
        actionLabel={t('vou_go_catalog_btn')}
        onActionClick={props.onBrowseCatalog}
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {props.items.map((item) => (
        <OwnedVoucherCard
          key={item.userVoucherId}
          item={item}
          onSelect={props.onSelectOwnedVoucher}
        />
      ))}
    </div>
  );
};

/**
 * Renders the My Vouchers tab (`GET /vouchers/me` status pills and masked voucher cards).
 *
 * @param props - Owned voucher items, filters, loading/error states, and selection callbacks.
 * @returns My Vouchers tab body content.
 */
const MyVouchersTabPanel = (props: {
  items: UserOwnedVoucherItemDto[];
  filters: MyVouchersFiltersState;
  isLoading: boolean;
  errorMessage: string | null;
  onSelectStatus: (status: 'ALL' | OwnedVoucherStatus) => void;
  onSelectOwnedVoucher: (userVoucherId: string) => void;
  onBrowseCatalog: () => void;
  onRetry: () => void;
}) => {
  const t = useTranslations('Wallet');

  const renderOwnedStatusLabel = (option: 'ALL' | OwnedVoucherStatus) => {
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

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        {OWNED_STATUS_OPTIONS.map((option) => {
          const isActive = props.filters.status === option;
          return (
            <button
              key={option}
              type="button"
              onClick={() => {
                const parsed = OwnedVoucherStatusFilterSchema.safeParse(option);
                if (parsed.success) {
                  props.onSelectStatus(parsed.data);
                }
              }}
              className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                isActive
                  ? 'bg-[#1D5E43] text-white'
                  : 'border border-[#E2DED6] bg-[#F7F5F0] text-[#5B6170] hover:bg-[#EFECE6]'
              }`}
            >
              {renderOwnedStatusLabel(option)}
            </button>
          );
        })}
      </div>

      {props.errorMessage && (
        <InlineAlert
          variant="error"
          title={t('vou_owned_err_title')}
          message={props.errorMessage}
          actionLabel={t('ref_retry_action')}
          onActionClick={props.onRetry}
        />
      )}

      <OwnedVouchersGridContent
        isLoading={props.isLoading}
        items={props.items}
        onBrowseCatalog={props.onBrowseCatalog}
        onSelectOwnedVoucher={props.onSelectOwnedVoucher}
      />
    </div>
  );
};

/**
 * Renders shared pagination and close controls in the `VoucherExchangeModal` footer.
 *
 * @param props - Pagination metadata, loading flag, page change handler, and modal close callback.
 * @returns Modal footer bar.
 */
const VoucherPaginationFooter = (props: {
  meta: ReferralVoucherPaginationMetaDto;
  isLoading: boolean;
  onChangePage: (nextPage: number) => void;
  onClose: () => void;
}) => {
  const t = useTranslations('Wallet');
  const safeTotalPages = Math.max(1, props.meta.totalPages);

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <span className="text-xs font-semibold text-[#5B6170]">
        {t('vou_page_summary', {
          page: props.meta.page,
          totalPages: safeTotalPages,
          total: props.meta.total,
        })}
      </span>

      <div className="flex flex-wrap items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={!props.meta.hasPrev || props.isLoading}
          onClick={() => {
            props.onChangePage(Math.max(1, props.meta.page - 1));
          }}
        >
          {t('ledger_prev_page')}
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={!props.meta.hasNext || props.isLoading}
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
 * Renders the 2-tab switcher pill (`Kho đổi quà` & `Voucher của tôi`) at the top of list view.
 *
 * @param props - Active tab, owned count, and tab select callback.
 * @returns Segmented tab switcher bar.
 */
const VoucherTabSwitcher = (props: {
  activeTab: VoucherModalTab;
  ownedTotal: number;
  onSelectTab: (tab: VoucherModalTab) => void;
}) => {
  const t = useTranslations('Wallet');

  return (
    <div className="inline-flex self-start rounded-full border border-[#E2DED6] bg-[#F7F5F0] p-1">
      <button
        type="button"
        onClick={() => {
          props.onSelectTab('catalog');
        }}
        className={`cursor-pointer rounded-full px-4 py-2 text-sm font-bold transition-colors ${
          props.activeTab === 'catalog'
            ? 'bg-white text-[#1C1F26] shadow-xs'
            : 'text-[#5B6170] hover:text-[#1C1F26]'
        }`}
      >
        {t('vou_tab_catalog')}
      </button>

      <button
        type="button"
        onClick={() => {
          props.onSelectTab('my-vouchers');
        }}
        className={`inline-flex cursor-pointer items-center gap-2 rounded-full px-4 py-2 text-sm font-bold transition-colors ${
          props.activeTab === 'my-vouchers'
            ? 'bg-white text-[#1C1F26] shadow-xs'
            : 'text-[#5B6170] hover:text-[#1C1F26]'
        }`}
      >
        <span>{t('vou_tab_my_vouchers')}</span>
        {props.ownedTotal > 0 && (
          <span className="rounded-full bg-[#DDEFE5] px-2 py-0.5 text-xs font-extrabold text-[#1D5E43]">
            {props.ownedTotal}
          </span>
        )}
      </button>
    </div>
  );
};

/**
 * Renders the Voucher Exchange & My Voucher Bag popup (`VoucherExchangeModal`) on `/vi-xu?modal=vouchers`.
 *
 * @param props - Open flag, available Gift Coin balance, and URL modal close callback.
 * @returns Controlled `Modal` (`size="xl"`) with 2 tabs and inline `onBack` detail steps.
 */
export const VoucherExchangeModal = (props: {
  isOpen: boolean;
  availableCoin: number;
  onClose: () => void;
}) => {
  const t = useTranslations('Wallet');
  const dispatch = useAppDispatch();

  const voucherTab = useAppSelector((state) => state.referralVoucher.voucherTab);
  const voucherStep = useAppSelector((state) => state.referralVoucher.voucherStep);

  const catalogItems = useAppSelector((state) => state.referralVoucher.catalogItems);
  const catalogMeta = useAppSelector((state) => state.referralVoucher.catalogMeta);
  const catalogFilters = useAppSelector((state) => state.referralVoucher.catalogFilters);
  const catalogStatus = useAppSelector((state) => state.referralVoucher.catalogStatus);
  const catalogError = useAppSelector((state) => state.referralVoucher.catalogError);

  const myVoucherItems = useAppSelector((state) => state.referralVoucher.myVoucherItems);
  const myVouchersMeta = useAppSelector((state) => state.referralVoucher.myVouchersMeta);
  const myVouchersFilters = useAppSelector((state) => state.referralVoucher.myVouchersFilters);
  const myVouchersStatus = useAppSelector((state) => state.referralVoucher.myVouchersStatus);
  const myVouchersError = useAppSelector((state) => state.referralVoucher.myVouchersError);

  const redeemStatus = useAppSelector((state) => state.referralVoucher.redeemStatus);
  const redeemError = useAppSelector((state) => state.referralVoucher.redeemError);
  const redeemErrorCode = useAppSelector((state) => state.referralVoucher.redeemErrorCode);
  const lastRedeemedVoucher = useAppSelector((state) => state.referralVoucher.lastRedeemedVoucher);

  const revealingUserVoucherId = useAppSelector(
    (state) => state.referralVoucher.revealingUserVoucherId,
  );
  const revealError = useAppSelector((state) => state.referralVoucher.revealError);

  useEffect(() => {
    if (!props.isOpen) {
      return;
    }

    dispatch(backToVoucherList());
    dispatch(clearVoucherFeedback());
  }, [dispatch, props.isOpen]);

  useEffect(() => {
    if (!props.isOpen || voucherTab !== 'catalog') {
      return;
    }

    void dispatch(fetchPublicVouchers(buildCatalogQuery(catalogFilters, props.availableCoin)));
  }, [catalogFilters, dispatch, props.availableCoin, props.isOpen, voucherTab]);

  useEffect(() => {
    if (!props.isOpen || voucherTab !== 'my-vouchers') {
      return;
    }

    void dispatch(fetchMyVouchers(buildMyVouchersQuery(myVouchersFilters)));
  }, [dispatch, myVouchersFilters, props.isOpen, voucherTab]);

  const selectedCatalogVoucher =
    voucherStep.mode === 'catalog-detail'
      ? (catalogItems.find(
          (item) => item.voucherId === voucherStep.voucherId || item.id === voucherStep.voucherId,
        ) ?? null)
      : null;

  const selectedOwnedVoucher =
    voucherStep.mode === 'owned-detail'
      ? (myVoucherItems.find((item) => item.userVoucherId === voucherStep.userVoucherId) ?? null)
      : null;

  const isCatalogDetail = voucherStep.mode === 'catalog-detail' && selectedCatalogVoucher !== null;
  const isOwnedDetail = voucherStep.mode === 'owned-detail' && selectedOwnedVoucher !== null;
  const isDetailStep = isCatalogDetail || isOwnedDetail;

  const resolveHeaderTexts = () => {
    if (isCatalogDetail) {
      return {
        title: t('vou_detail_redeem_title'),
        subtitle: t('vou_detail_redeem_subtitle'),
        backLabel: t('vou_back_to_catalog'),
      };
    }
    if (isOwnedDetail) {
      return {
        title: t('vou_detail_owned_title'),
        subtitle: t('vou_detail_owned_subtitle'),
        backLabel: t('vou_back_to_bag'),
      };
    }
    return {
      title: t('slot_vouchers_title'),
      subtitle: t('vou_modal_subtitle'),
      backLabel: t('vou_back_to_catalog'),
    };
  };

  const headerTexts = resolveHeaderTexts();

  const handleConfirmRedeem = async () => {
    if (!selectedCatalogVoucher) {
      return;
    }
    const targetId = selectedCatalogVoucher.voucherId || selectedCatalogVoucher.id;
    const action = await dispatch(executeRedeemVoucher({ voucherId: targetId }));
    if (action.meta.requestStatus === 'fulfilled') {
      void dispatch(fetchWalletOverview());
    }
  };

  const renderModalFooter = () => {
    if (isDetailStep) {
      return null;
    }
    if (voucherTab === 'catalog') {
      return (
        <VoucherPaginationFooter
          meta={catalogMeta}
          isLoading={catalogStatus === 'loading'}
          onChangePage={(page) => {
            dispatch(setCatalogFilters({ page }));
          }}
          onClose={props.onClose}
        />
      );
    }
    return (
      <VoucherPaginationFooter
        meta={myVouchersMeta}
        isLoading={myVouchersStatus === 'loading'}
        onChangePage={(page) => {
          dispatch(setMyVouchersFilters({ page }));
        }}
        onClose={props.onClose}
      />
    );
  };

  const renderModalBody = () => {
    if (isCatalogDetail && selectedCatalogVoucher) {
      return (
        <CatalogRedeemStepPanel
          voucher={selectedCatalogVoucher}
          availableCoin={props.availableCoin}
          isRedeeming={redeemStatus === 'loading'}
          redeemErrorCode={redeemErrorCode}
          redeemErrorMessage={redeemError}
          lastRedeemedVoucher={lastRedeemedVoucher}
          revealingUserVoucherId={revealingUserVoucherId}
          revealError={revealError}
          onConfirmRedeem={() => {
            void handleConfirmRedeem();
          }}
          onRevealCode={(params) => {
            void dispatch(fetchRevealedVoucherCode(params));
          }}
          onOpenMyVoucherBag={() => {
            dispatch(setVoucherTab('my-vouchers'));
          }}
          onDismissError={() => {
            dispatch(clearVoucherFeedback());
          }}
        />
      );
    }

    if (isOwnedDetail && selectedOwnedVoucher) {
      return (
        <OwnedVoucherDetailStepPanel
          ownedVoucher={selectedOwnedVoucher}
          revealingUserVoucherId={revealingUserVoucherId}
          revealError={revealError}
          onRevealCode={(params) => {
            void dispatch(fetchRevealedVoucherCode(params));
          }}
        />
      );
    }

    return (
      <div className="flex flex-col gap-5">
        <VoucherTabSwitcher
          activeTab={voucherTab}
          ownedTotal={myVouchersMeta.total}
          onSelectTab={(tab) => {
            dispatch(setVoucherTab(tab));
          }}
        />

        {voucherTab === 'catalog' ? (
          <VoucherCatalogTabPanel
            items={catalogItems}
            filters={catalogFilters}
            isLoading={catalogStatus === 'loading'}
            errorMessage={catalogError}
            onUpdateFilters={(updates) => {
              dispatch(setCatalogFilters(updates));
            }}
            onSelectVoucher={(voucherId) => {
              dispatch(openCatalogVoucherDetail(voucherId));
            }}
            onRetry={() => {
              void dispatch(
                fetchPublicVouchers(buildCatalogQuery(catalogFilters, props.availableCoin)),
              );
            }}
          />
        ) : (
          <MyVouchersTabPanel
            items={myVoucherItems}
            filters={myVouchersFilters}
            isLoading={myVouchersStatus === 'loading'}
            errorMessage={myVouchersError}
            onSelectStatus={(status) => {
              dispatch(setMyVouchersFilters({ status }));
            }}
            onSelectOwnedVoucher={(userVoucherId) => {
              dispatch(openOwnedVoucherDetail(userVoucherId));
            }}
            onBrowseCatalog={() => {
              dispatch(setVoucherTab('catalog'));
            }}
            onRetry={() => {
              void dispatch(fetchMyVouchers(buildMyVouchersQuery(myVouchersFilters)));
            }}
          />
        )}
      </div>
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
      backLabel={headerTexts.backLabel}
      size="xl"
      title={headerTexts.title}
      subtitle={headerTexts.subtitle}
      headerExtra={
        <div className="inline-flex items-center gap-2 rounded-full border border-[#E2DED6] bg-[#FAF8F4] px-3 py-1">
          <span className="text-xs font-semibold text-[#5B6170]">{t('vou_balance_label')}</span>
          <CoinBadge amount={props.availableCoin} size="sm" />
        </div>
      }
      footer={renderModalFooter()}
    >
      {renderModalBody()}
    </Modal>
  );
};
