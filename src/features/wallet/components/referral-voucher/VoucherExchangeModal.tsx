'use client';

/**
 * Hộp thoại Đổi Voucher Bằng Xu (`VoucherExchangeModal`) mở trực tiếp trên `/vi-xu?modal=vouchers`
 * trong `Modal` (`size="xl"`), cho phép duyệt toàn bộ kho ưu đãi GiftMatch & Đối tác,
 * lọc theo nguồn phát hành / khả năng đổi xu / tồn kho, chuyển nhanh sang Kho voucher cá nhân
 * và xác nhận đổi Gift Coin nguyên tử kèm bước chi tiết `onBack` ngay trong cùng hộp thoại.
 */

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
  const targetId = props.item.voucherId || props.item.id;
  const defaultPartner = props.item.sourceType === 'INTERNAL' ? 'Ưu đãi GiftMatch' : 'Đối tác';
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
                {outOfStock ? 'Hết suất' : `Còn ${props.item.availableQuantity} suất`}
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
              {canAfford ? 'Đủ xu đổi ngay' : `Thiếu ${formatCoinAmount(missingCoins)} xu`}
            </Badge>
          </div>
        )}

        <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-[#7D828A]">
          <span>
            {props.item.validUntil
              ? `HSD: ${formatDateTimeVi(props.item.validUntil)}`
              : 'Không giới hạn ngày hết hạn'}
          </span>
          {typeof props.item.remainingQuotaForMe === 'number' && (
            <span>
              · {`Còn ${props.item.remainingQuotaForMe}/${props.item.maxPerUser} lượt đổi`}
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
          {outOfStock ? 'Xem điều kiện' : 'Xem & đổi ngay'}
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
        title="Không tìm thấy voucher phù hợp"
        description="Thử thay đổi từ khóa tìm kiếm hoặc nới lỏng bộ lọc đối tác và số xu."
        actionLabel="Đặt lại bộ lọc"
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
 * Maps a voucher catalog source filter option to its Vietnamese label.
 *
 * @param option - Voucher source type filter or `ALL`.
 * @returns Vietnamese source filter label.
 */
const renderSourceLabel = (option: 'ALL' | VoucherSourceType): string => {
  if (option === 'INTERNAL') {
    return 'GiftMatch';
  }
  if (option === 'THIRD_PARTY') {
    return 'Đối tác';
  }
  return 'Tất cả nguồn';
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
      backLabel="Kho đổi quà"
      size="xl"
      title={isDetailStep ? 'Chi tiết & xác nhận đổi voucher' : 'Đổi voucher bằng xu'}
      subtitle={
        isDetailStep
          ? 'Kiểm tra điều kiện áp dụng trước khi xác nhận trừ Gift Coin.'
          : 'Sử dụng số dư Gift Coin khả dụng để đổi ngay mã ưu đãi độc quyền từ GiftMatch và đối tác.'
      }
      headerExtra={
        <div className="hidden items-center gap-2 rounded-full border border-[#ECE6DA] bg-[#FCF9F2] px-3 py-1 sm:inline-flex">
          <span className="text-xs font-semibold text-[#7D828A]">Khả dụng</span>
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
              placeholder="Tìm tên ưu đãi hoặc thương hiệu đối tác..."
              buttonText="Tìm"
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
                  Đủ xu đổi ngay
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
                  Hiện cả mã hết hàng
                </button>
              </div>
            </div>
          </div>

          <Toast
            isOpen={Boolean(catalogError)}
            variant="error"
            title="Không thể tải kho đổi quà"
            message={catalogError ?? ''}
            actionLabel="Tải lại"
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
