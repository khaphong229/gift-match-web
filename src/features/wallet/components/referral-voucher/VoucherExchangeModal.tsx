'use client';

/**
 * Hộp thoại Đổi Voucher Bằng Xu (`VoucherExchangeModal`) mở trực tiếp trên `/vi-xu?modal=vouchers`
 * trong `Modal` (`size="xl"`), cho phép duyệt toàn bộ kho ưu đãi GiftMatch & Đối tác,
 * lọc theo nguồn phát hành / khả năng đổi xu / tồn kho, chuyển nhanh sang Kho voucher cá nhân
 * và xác nhận đổi Gift Coin nguyên tử kèm bước chi tiết `onBack` ngay trong cùng hộp thoại.
 */

import { useTranslations } from 'next-intl';
import { useEffect, useState } from 'react';
import { AppIcon, FeatureIcon } from '@/components/icons';
import { Badge, Button, CoinBadge, EmptyState, Modal, SearchInput, Toast } from '@/components/ui';
import { formatCoinAmount, formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import {
  backToVoucherList,
  clearVoucherFeedback,
  executeRedeemVoucher,
  fetchMyVouchers,
  fetchPublicVouchers,
  fetchRevealedVoucherCode,
  openCatalogVoucherDetail,
  setCatalogFilters,
  setVoucherTab,
} from '@/features/wallet/slices/referralVoucherSlice';
import { fetchWalletOverview } from '@/features/wallet/slices/walletSlice';
import type {
  PublicVoucherItemDto,
  PublicVouchersQueryParams,
  ReferralVoucherPaginationMetaDto,
  VoucherCatalogFiltersState,
  VoucherSourceType,
} from '@/features/wallet/types/referralVoucher.types';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import { VoucherSourceFilterSchema } from '@/validations/ReferralValidation';
import { CatalogRedeemStepPanel } from './VoucherDetailStepPanel';

const SOURCE_FILTER_OPTIONS: readonly ('ALL' | VoucherSourceType)[] = [
  'ALL',
  'INTERNAL',
  'THIRD_PARTY',
];

/**
 * Builds clean query parameters for `GET /vouchers` from catalog filter state and available balance.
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
 * Renders a single redeemable catalog voucher card with live coin affordability feedback.
 *
 * @param props - Public catalog voucher item, current available coins, and inspect handler.
 * @returns Interactive catalog voucher card.
 */
const ExchangeCatalogVoucherCard = (props: {
  item: PublicVoucherItemDto;
  availableCoin: number;
  onSelect: (voucherId: string) => void;
}) => {
  const t = useTranslations('Wallet');
  const targetId = props.item.voucherId || props.item.id;
  const defaultPartner =
    props.item.sourceType === 'INTERNAL' ? t('vou_partner_giftmatch') : t('vou_source_partner');
  const partnerLabel = props.item.partnerName ?? defaultPartner;
  const outOfStock = !props.item.inStock || props.item.availableQuantity <= 0;
  const canAfford = props.availableCoin >= props.item.costCoin;
  const missingCoins = Math.max(0, props.item.costCoin - props.availableCoin);

  return (
    <article className="flex flex-col justify-between rounded-[24px] border border-[#ECE6DA] bg-white p-5 shadow-[0_1px_2px_rgba(28,31,38,0.06),0_4px_14px_rgba(28,31,38,0.06)] transition-all duration-200 hover:-translate-y-0.5 hover:shadow-[0_12px_32px_rgba(28,31,38,0.1)]">
      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FDF3D8]">
              <FeatureIcon name="gift-card" size={28} />
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge variant="tag" icon={<AppIcon name="tag" size={11} />}>
                {partnerLabel}
              </Badge>
              <Badge variant={outOfStock ? 'error' : 'success'}>
                {outOfStock
                  ? t('vou_out_of_stock_badge')
                  : t('vou_stock_left', { count: props.item.availableQuantity })}
              </Badge>
            </div>
          </div>

          <CoinBadge amount={props.item.costCoin} size="sm" />
        </div>

        <h3 className="mt-3.5 line-clamp-2 text-base leading-snug font-extrabold text-[#23272D]">
          {props.item.title}
        </h3>

        {props.item.benefit && (
          <p className="mt-1 line-clamp-1 text-xs font-bold text-[#EF6B5B]">{props.item.benefit}</p>
        )}

        {props.item.description && (
          <p className="mt-1 line-clamp-2 text-xs leading-relaxed font-medium text-[#7D828A]">
            {props.item.description}
          </p>
        )}

        {!outOfStock && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Badge variant={canAfford ? 'primary' : 'warning'}>
              {canAfford
                ? t('vou_card_can_afford')
                : t('vou_card_need_more_coins', { missing: formatCoinAmount(missingCoins) })}
            </Badge>
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-[#7D828A]">
          <span>
            {props.item.validUntil
              ? t('vou_valid_until', { date: formatDateTimeVi(props.item.validUntil) })
              : t('vou_no_expiry')}
          </span>
          {typeof props.item.remainingQuotaForMe === 'number' && (
            <span>
              ·{' '}
              {t('vou_quota_left', {
                remaining: props.item.remainingQuotaForMe,
                max: props.item.maxPerUser,
              })}
            </span>
          )}
        </div>
      </div>

      <div className="mt-4 border-t border-[#F3EFE6] pt-3.5">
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
    </article>
  );
};

/**
 * Renders the catalog voucher grid, loading skeletons, or empty filter state.
 *
 * @param props - Loading flag, catalog items, available balance, and selection/reset handlers.
 * @returns Catalog grid or state placeholder.
 */
const ExchangeCatalogGridContent = (props: {
  isLoading: boolean;
  items: PublicVoucherItemDto[];
  availableCoin: number;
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
            className="h-56 animate-pulse rounded-[24px] border border-[#ECE6DA] bg-[#FCF9F2]"
          />
        ))}
      </div>
    );
  }

  if (props.items.length === 0) {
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

  return (
    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
      {props.items.map((item) => (
        <ExchangeCatalogVoucherCard
          key={item.voucherId || item.id}
          item={item}
          availableCoin={props.availableCoin}
          onSelect={props.onSelectVoucher}
        />
      ))}
    </div>
  );
};

/**
 * Renders pagination and close controls in the `VoucherExchangeModal` footer.
 *
 * @param props - Pagination metadata, loading flag, page navigation handler, and modal close callback.
 * @returns Modal footer bar.
 */
const ExchangePaginationFooter = (props: {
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
 * Renders the Coin Voucher Exchange Store popup (`VoucherExchangeModal`) on `/vi-xu?modal=vouchers`.
 *
 * @param props - Visibility, available Gift Coin balance, vault switch callback, and close callback.
 * @returns Controlled `Modal` (`size="xl"`) for browsing and redeeming vouchers with inline `onBack` confirmation.
 */
export const VoucherExchangeModal = (props: {
  isOpen: boolean;
  availableCoin: number;
  onOpenVoucherVault: () => void;
  onClose: () => void;
}) => {
  const t = useTranslations('Wallet');
  const dispatch = useAppDispatch();

  const voucherStep = useAppSelector((state) => state.referralVoucher.voucherStep);
  const catalogItems = useAppSelector((state) => state.referralVoucher.catalogItems);
  const catalogMeta = useAppSelector((state) => state.referralVoucher.catalogMeta);
  const catalogFilters = useAppSelector((state) => state.referralVoucher.catalogFilters);
  const catalogStatus = useAppSelector((state) => state.referralVoucher.catalogStatus);
  const catalogError = useAppSelector((state) => state.referralVoucher.catalogError);

  const redeemStatus = useAppSelector((state) => state.referralVoucher.redeemStatus);
  const redeemError = useAppSelector((state) => state.referralVoucher.redeemError);
  const redeemErrorCode = useAppSelector((state) => state.referralVoucher.redeemErrorCode);
  const lastRedeemedVoucher = useAppSelector((state) => state.referralVoucher.lastRedeemedVoucher);
  const revealingUserVoucherId = useAppSelector(
    (state) => state.referralVoucher.revealingUserVoucherId,
  );
  const revealError = useAppSelector((state) => state.referralVoucher.revealError);

  const [searchDraft, setSearchDraft] = useState(catalogFilters.search);

  useEffect(() => {
    if (!props.isOpen) {
      return;
    }

    dispatch(setVoucherTab('catalog'));
    dispatch(backToVoucherList());
    dispatch(clearVoucherFeedback());
  }, [dispatch, props.isOpen]);

  useEffect(() => {
    if (!props.isOpen) {
      return;
    }

    void dispatch(fetchPublicVouchers(buildCatalogQuery(catalogFilters, props.availableCoin)));
  }, [catalogFilters, dispatch, props.availableCoin, props.isOpen]);

  const selectedCatalogVoucher =
    voucherStep.mode === 'catalog-detail'
      ? (catalogItems.find(
          (item) => item.voucherId === voucherStep.voucherId || item.id === voucherStep.voucherId,
        ) ?? null)
      : null;

  const isDetailStep = selectedCatalogVoucher !== null;

  const renderSourceLabel = (option: 'ALL' | VoucherSourceType): string => {
    if (option === 'INTERNAL') {
      return t('vou_source_internal');
    }
    if (option === 'THIRD_PARTY') {
      return t('vou_source_partner');
    }
    return t('vou_source_all');
  };

  const handleResetFilters = () => {
    setSearchDraft('');
    dispatch(
      setCatalogFilters({
        page: 1,
        sourceType: 'ALL',
        search: '',
        affordableOnly: false,
        includeOutOfStock: true,
      }),
    );
  };

  const handleConfirmRedeem = async () => {
    if (!selectedCatalogVoucher) {
      return;
    }
    const targetId = selectedCatalogVoucher.voucherId || selectedCatalogVoucher.id;
    const action = await dispatch(executeRedeemVoucher({ voucherId: targetId }));
    if (action.meta.requestStatus === 'fulfilled') {
      void dispatch(fetchWalletOverview());
      void dispatch(fetchMyVouchers({ page: 1, limit: 1 }));
    }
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
      backLabel={t('vou_back_to_catalog')}
      size="xl"
      title={isDetailStep ? t('vou_detail_redeem_title') : t('vou_exchange_title')}
      subtitle={isDetailStep ? t('vou_detail_redeem_subtitle') : t('vou_exchange_subtitle')}
      headerExtra={
        <div className="hidden items-center gap-2 rounded-full border border-[#ECE6DA] bg-[#FCF9F2] px-3 py-1 sm:inline-flex">
          <span className="text-xs font-semibold text-[#7D828A]">{t('vou_balance_label')}</span>
          <CoinBadge amount={props.availableCoin} size="sm" />
        </div>
      }
      footer={
        isDetailStep ? null : (
          <ExchangePaginationFooter
            meta={catalogMeta}
            isLoading={catalogStatus === 'loading'}
            onChangePage={(page) => {
              dispatch(setCatalogFilters({ page }));
            }}
            onClose={props.onClose}
          />
        )
      }
    >
      {isDetailStep && selectedCatalogVoucher ? (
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
          onOpenMyVoucherBag={props.onOpenVoucherVault}
          onDismissError={() => {
            dispatch(clearVoucherFeedback());
          }}
        />
      ) : (
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-3.5 rounded-[24px] border border-[#ECE6DA] bg-[#FCF9F2]/75 p-4">
            <SearchInput
              variant="full"
              value={searchDraft}
              placeholder={t('vou_search_placeholder')}
              buttonText={t('vou_search_btn')}
              onChange={(e) => {
                setSearchDraft(e.target.value);
              }}
              onSubmit={() => {
                dispatch(setCatalogFilters({ search: searchDraft.trim() }));
              }}
              className="h-13! border-[#ECE6DA]! bg-white! shadow-none! transition-colors focus-within:border-[#EF6B5B]!"
              inputClassName="text-sm!"
            />

            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                {SOURCE_FILTER_OPTIONS.map((option) => {
                  const isActive = catalogFilters.sourceType === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => {
                        const parsed = VoucherSourceFilterSchema.safeParse(option);
                        if (parsed.success) {
                          dispatch(setCatalogFilters({ sourceType: parsed.data }));
                        }
                      }}
                      className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                        isActive
                          ? 'bg-[#EF6B5B] text-white shadow-xs'
                          : 'border border-[#ECE6DA] bg-white text-[#7D828A] hover:bg-[#F3EFE6] hover:text-[#23272D]'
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
                    dispatch(setCatalogFilters({ affordableOnly: !catalogFilters.affordableOnly }));
                  }}
                  className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                    catalogFilters.affordableOnly
                      ? 'bg-[#FDF3D8] text-[#7A5300] ring-1 ring-[#F2B544]'
                      : 'border border-[#ECE6DA] bg-white text-[#7D828A] hover:bg-[#F3EFE6] hover:text-[#23272D]'
                  }`}
                >
                  {t('vou_filter_affordable')}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    dispatch(
                      setCatalogFilters({ includeOutOfStock: !catalogFilters.includeOutOfStock }),
                    );
                  }}
                  className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-bold transition-colors ${
                    catalogFilters.includeOutOfStock
                      ? 'bg-[#FDE8E1] text-[#EF6B5B] ring-1 ring-[#EF6B5B]/30'
                      : 'border border-[#ECE6DA] bg-white text-[#7D828A] hover:bg-[#F3EFE6] hover:text-[#23272D]'
                  }`}
                >
                  {t('vou_filter_include_out_of_stock')}
                </button>
              </div>
            </div>
          </div>

          <Toast
            isOpen={Boolean(catalogError)}
            variant="error"
            title={t('vou_catalog_err_title')}
            message={catalogError ?? ''}
            actionLabel={t('ref_retry_action')}
            onActionClick={() => {
              void dispatch(
                fetchPublicVouchers(buildCatalogQuery(catalogFilters, props.availableCoin)),
              );
            }}
            onClose={() => {
              dispatch(clearVoucherFeedback());
            }}
          />

          <ExchangeCatalogGridContent
            isLoading={catalogStatus === 'loading'}
            items={catalogItems}
            availableCoin={props.availableCoin}
            onSelectVoucher={(voucherId) => {
              dispatch(openCatalogVoucherDetail(voucherId));
            }}
            onResetFilters={handleResetFilters}
          />
        </div>
      )}
    </Modal>
  );
};
