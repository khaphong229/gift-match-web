'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { AppIcon } from '@/components/icons';
import {
  Badge,
  Button,
  Card,
  Chip,
  EmptyState,
  InlineAlert,
  Modal,
  SearchInput,
  toast,
} from '@/components/ui';
import { UserPageHeader } from '@/components/user';
import { updateCoinBalance } from '@/features/auth/slices/authSlice';
import { CLIENT_BILLING_CONTAINER_CLASS } from '@/features/billing/constants/clientLayout';
import { formatCoinAmount, formatDateTimeVi } from '@/features/billing/utils/billingHttp';
import { resolveOwnedVoucherBadgeVariant } from '@/features/wallet/components/referral-voucher/VoucherDetailStepPanel';
import {
  clearVoucherFeedback,
  executeRedeemVoucher,
  fetchMyVouchers,
  fetchPublicVouchers,
  fetchRevealedVoucherCode,
  setCatalogFilters,
  setMyVouchersFilters,
} from '@/features/wallet/slices/referralVoucherSlice';
import { fetchWalletOverview, syncWalletBalances } from '@/features/wallet/slices/walletSlice';
import type {
  MyVouchersFiltersState,
  MyVouchersQueryParams,
  OwnedVoucherStatus,
  PublicVoucherItemDto,
  PublicVouchersQueryParams,
  RedeemVoucherResponseDto,
  ReferralVoucherPaginationMetaDto,
  UserOwnedVoucherItemDto,
  VoucherCatalogFiltersState,
  VoucherSourceType,
} from '@/features/wallet/types/referralVoucher.types';
import { isRewardWonVoucher } from '@/features/wallet/utils/voucherFormatters';
import { useAppDispatch, useAppSelector } from '@/stores/hooks';
import {
  OwnedVoucherChannelFilterSchema,
  VoucherSourceFilterSchema,
} from '@/validations/ReferralValidation';

type VoucherCenterTab = 'catalog' | 'vault';

type VaultQuickFilterKey = 'ALL' | 'USABLE' | 'WALLET_EXCHANGE' | 'LUCKY_SPIN';

const PAGE_LIMIT = 12;

const SOURCE_FILTERS: readonly { value: 'ALL' | VoucherSourceType; label: string }[] = [
  { value: 'ALL', label: 'Tất cả' },
  { value: 'INTERNAL', label: 'GiftMatch' },
  { value: 'THIRD_PARTY', label: 'Đối tác' },
];

const VAULT_FILTERS: readonly { key: VaultQuickFilterKey; label: string }[] = [
  { key: 'ALL', label: 'Tất cả' },
  { key: 'USABLE', label: 'Khả dụng' },
  { key: 'WALLET_EXCHANGE', label: 'Đổi bằng xu' },
  { key: 'LUCKY_SPIN', label: 'Trúng thưởng' },
];

const shortDayMonthFormatter = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh',
  day: '2-digit',
  month: '2-digit',
});

/**
 * Formats an ISO date string into compact `dd/MM` in `Asia/Ho_Chi_Minh` timezone.
 *
 * @param iso - ISO date string or nullable value.
 * @returns Short `dd/MM` string or `null` when missing or invalid.
 */
const formatShortDayMonth = (iso: string | null | undefined): string | null => {
  if (!iso || iso.trim().length === 0) {
    return null;
  }
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) {
    return null;
  }

  const parts = shortDayMonthFormatter.formatToParts(parsed);
  let day = '';
  let month = '';
  for (const part of parts) {
    if (part.type === 'day') {
      day = part.value;
    } else if (part.type === 'month') {
      month = part.value;
    }
  }
  if (day.length === 0 || month.length === 0) {
    return null;
  }
  return `${day}/${month}`;
};

/**
 * Combines benefit, conditions, or description with compact `HSD: dd/MM` into a single card subtitle.
 *
 * @param item - Public catalog voucher DTO.
 * @returns Concise Vietnamese subtitle text.
 */
const buildCatalogSubtitle = (item: PublicVoucherItemDto): string => {
  const parts: string[] = [];
  const primaryText = item.benefit ?? item.conditions ?? item.description;
  if (primaryText && primaryText.trim().length > 0) {
    parts.push(primaryText.trim());
  }

  const shortExpiry = formatShortDayMonth(item.validUntil);
  if (shortExpiry) {
    parts.push(`HSD: ${shortExpiry}`);
  }

  return parts.length > 0 ? parts.join(' · ') : 'Ưu đãi đổi trực tiếp bằng Gift Coin';
};

/**
 * Resolves catalog CTA label and disabled state based on stock, user quota, and coin affordability.
 *
 * @param item - Public catalog voucher DTO.
 * @param availableCoin - Current available Gift Coin balance.
 * @returns Button label, disabled flag, and out-of-stock indicator.
 */
const resolveCatalogCtaState = (
  item: PublicVoucherItemDto,
  availableCoin: number,
): { label: string; disabled: boolean; outOfStock: boolean } => {
  const quotaExhausted =
    typeof item.remainingQuotaForMe === 'number' && item.remainingQuotaForMe <= 0;
  const outOfStock =
    !item.inStock || item.availableQuantity <= 0 || !item.isRedeemable || quotaExhausted;

  if (outOfStock) {
    return { label: 'Hết lượt', disabled: true, outOfStock: true };
  }

  if (availableCoin < item.costCoin) {
    return { label: 'Thiếu xu', disabled: true, outOfStock: false };
  }

  return {
    label: `Đổi ngay (${formatCoinAmount(item.costCoin)} xu)`,
    disabled: false,
    outOfStock: false,
  };
};

/**
 * Maps an owned voucher lifecycle status to its Vietnamese pill label.
 *
 * @param status - Owned voucher status enum.
 * @returns Localized Vietnamese status label.
 */
const resolveVaultStatusLabel = (status: OwnedVoucherStatus): string => {
  if (status === 'ISSUED') {
    return 'Khả dụng';
  }
  if (status === 'REDEEMED') {
    return 'Đã dùng';
  }
  if (status === 'EXPIRED') {
    return 'Hết hạn';
  }
  return 'Đã thu hồi';
};

/**
 * Determines which quick filter pill is currently selected for the Vault tab.
 *
 * @param filters - Active `myVouchersFilters` state.
 * @returns Active `VaultQuickFilterKey`.
 */
const resolveActiveVaultQuickFilter = (filters: MyVouchersFiltersState): VaultQuickFilterKey => {
  if (filters.channel === 'WALLET_EXCHANGE') {
    return 'WALLET_EXCHANGE';
  }
  if (filters.channel === 'LUCKY_SPIN') {
    return 'LUCKY_SPIN';
  }
  if (filters.status === 'ISSUED') {
    return 'USABLE';
  }
  return 'ALL';
};

/**
 * Builds clean query params for `GET /vouchers` from catalog filters and current balance.
 *
 * @param filters - Catalog filter state.
 * @param availableCoin - Current available Gift Coin balance.
 * @returns Sanitized query payload.
 */
const buildCatalogQuery = (
  filters: VoucherCatalogFiltersState,
  availableCoin: number,
): PublicVouchersQueryParams => {
  const query: PublicVouchersQueryParams = {
    page: filters.page,
    limit: PAGE_LIMIT,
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
 * Builds clean query params for `GET /vouchers/me` from owned voucher filters.
 *
 * @param filters - Owned voucher filter state.
 * @returns Sanitized query payload.
 */
const buildVaultQuery = (filters: MyVouchersFiltersState): MyVouchersQueryParams => {
  const query: MyVouchersQueryParams = {
    page: filters.page,
    limit: PAGE_LIMIT,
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
 * Writes a voucher code string to the system clipboard safely.
 *
 * @param code - Voucher code text to copy.
 * @returns `true` when clipboard write succeeds, otherwise `false`.
 */
const copyCodeSafely = async (code: string): Promise<boolean> => {
  if (typeof navigator === 'undefined' || !navigator.clipboard) {
    return false;
  }
  try {
    await navigator.clipboard.writeText(code);
    return true;
  } catch {
    return false;
  }
};

/**
 * Renders a compact pagination bar when there are multiple pages.
 *
 * @param props - Pagination meta, loading flag, and page change handler.
 * @returns Pagination row or `null` when only one page exists.
 */
const VoucherPaginationBar = (props: {
  meta: ReferralVoucherPaginationMetaDto;
  isLoading: boolean;
  onChangePage: (page: number) => void;
}) => {
  if (props.meta.totalPages <= 1) {
    return null;
  }

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
      <span className="text-xs font-semibold text-gm-ink-muted tabular-nums">
        {`Trang ${props.meta.page}/${props.meta.totalPages} · ${props.meta.total} voucher`}
      </span>
      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          size="sm"
          disabled={!props.meta.hasPrev || props.isLoading}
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

/**
 * Renders a single catalog voucher card matching Figma `11:2806`.
 *
 * @param props - Catalog voucher item, available balance, and redeem trigger.
 * @returns Interactive voucher card.
 */
const CatalogVoucherCard = (props: {
  item: PublicVoucherItemDto;
  availableCoin: number;
  onRedeemClick: (item: PublicVoucherItemDto) => void;
}) => {
  const cta = resolveCatalogCtaState(props.item, props.availableCoin);
  const subtitle = buildCatalogSubtitle(props.item);
  const partnerLabel =
    props.item.partnerName ?? (props.item.sourceType === 'THIRD_PARTY' ? 'Đối tác' : null);

  return (
    <Card
      as="article"
      variant="interactive"
      radius="lg"
      padding="md"
      className="flex flex-col gap-3"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Badge variant="warning" className="border border-gm-outline">
          {`${formatCoinAmount(props.item.costCoin)} xu`}
        </Badge>

        <div className="flex flex-wrap items-center gap-1.5">
          {partnerLabel && <Badge variant="tag">{partnerLabel}</Badge>}
          {cta.outOfStock && <Badge variant="error">Hết lượt</Badge>}
        </div>
      </div>

      <h3 className="text-lg leading-6 font-bold text-gm-ink">{props.item.title}</h3>

      <p className="line-clamp-2 text-xs font-semibold text-gm-ink-muted">{subtitle}</p>

      <Button
        variant="primary"
        size="md"
        className="mt-auto"
        disabled={cta.disabled}
        onClick={() => {
          props.onRedeemClick(props.item);
        }}
      >
        {cta.label}
      </Button>
    </Card>
  );
};

/**
 * Renders loading skeletons, empty state, or the 3-column catalog voucher grid.
 *
 * @param props - Loading flag, items, available coin balance, reset handler, and redeem selector.
 * @returns Catalog grid body.
 */
const CatalogGridBody = (props: {
  isLoading: boolean;
  items: readonly PublicVoucherItemDto[];
  availableCoin: number;
  onResetFilters: () => void;
  onRedeemClick: (item: PublicVoucherItemDto) => void;
}) => {
  if (props.isLoading) {
    return (
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3" aria-busy="true">
        {[1, 2, 3, 4, 5, 6].map((id) => (
          <div
            key={id}
            className="h-48 animate-pulse rounded-gm-card-lg border border-gm-outline bg-gm-surface"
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
        title="Chưa có voucher phù hợp"
        description="Thử xóa từ khóa hoặc đổi bộ lọc để xem thêm ưu đãi khả dụng."
        actionLabel="Đặt lại bộ lọc"
        onActionClick={props.onResetFilters}
        className="py-10 shadow-none"
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
      {props.items.map((item) => (
        <CatalogVoucherCard
          key={item.voucherId || item.id}
          item={item}
          availableCoin={props.availableCoin}
          onRedeemClick={props.onRedeemClick}
        />
      ))}
    </div>
  );
};

/**
 * Renders a single owned voucher card in the `Kho của tôi` tab.
 *
 * @param props - Owned voucher item, cached revealed code, revealing flag, and reveal/copy callback.
 * @returns Owned voucher card with dashed code strip and action button.
 */
const VaultVoucherCard = (props: {
  item: UserOwnedVoucherItemDto;
  revealedCode: string | null;
  isRevealing: boolean;
  onRevealAndCopy: (item: UserOwnedVoucherItemDto) => void;
}) => {
  const isRewardWon = isRewardWonVoucher(props.item);
  const displayedCode = props.revealedCode ?? props.item.code ?? props.item.maskedCode;
  const expiryLabel = props.item.validUntil
    ? `HSD: ${formatDateTimeVi(props.item.validUntil)}`
    : 'Không giới hạn hạn dùng';

  return (
    <Card as="article" radius="lg" padding="md" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge variant={resolveOwnedVoucherBadgeVariant(props.item.status)}>
          {resolveVaultStatusLabel(props.item.status)}
        </Badge>
        <Badge
          variant={isRewardWon ? 'warning' : 'primary'}
          icon={<AppIcon name={isRewardWon ? 'sparkle' : 'coin'} size={11} />}
        >
          {isRewardWon ? 'Trúng thưởng' : 'Đổi bằng xu'}
        </Badge>
      </div>

      <h3 className="text-lg leading-6 font-bold text-gm-ink">{props.item.title}</h3>

      <p className="text-xs font-semibold text-gm-ink-muted">{expiryLabel}</p>

      <div className="rounded-xl border border-dashed border-gm-outline bg-gm-canvas px-3.5 py-2.5 text-center font-mono text-sm font-bold tracking-widest text-gm-ink">
        {displayedCode}
      </div>

      <Button
        variant="primary"
        size="md"
        className="mt-auto"
        isLoading={props.isRevealing}
        loadingText="Đang mở mã..."
        leftIcon={<AppIcon name="copy" size={15} />}
        onClick={() => {
          props.onRevealAndCopy(props.item);
        }}
      >
        Hiện mã &amp; sao chép
      </Button>
    </Card>
  );
};

/**
 * Renders loading skeletons, empty state, or the 3-column owned voucher grid.
 *
 * @param props - Loading flag, owned items, revealed code cache, revealing ID, and callbacks.
 * @returns Vault grid body.
 */
const VaultGridBody = (props: {
  isLoading: boolean;
  items: readonly UserOwnedVoucherItemDto[];
  revealedCodesByUserVoucherId: Record<string, string>;
  revealingUserVoucherId: string | null;
  onRevealAndCopy: (item: UserOwnedVoucherItemDto) => void;
  onSwitchToCatalog: () => void;
}) => {
  if (props.isLoading) {
    return (
      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3" aria-busy="true">
        {[1, 2, 3].map((id) => (
          <div
            key={id}
            className="h-52 animate-pulse rounded-gm-card-lg border border-gm-outline bg-gm-surface"
          />
        ))}
      </div>
    );
  }

  if (props.items.length === 0) {
    return (
      <EmptyState
        mascotVariant="coin"
        mascotSize={96}
        title="Kho voucher đang trống"
        description="Đổi voucher bằng Gift Coin hoặc tham gia Vòng quay may mắn để nhận ưu đãi."
        actionLabel="Đổi bằng xu ngay"
        onActionClick={props.onSwitchToCatalog}
        className="py-10 shadow-none"
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
      {props.items.map((item) => (
        <VaultVoucherCard
          key={item.userVoucherId}
          item={item}
          revealedCode={props.revealedCodesByUserVoucherId[item.userVoucherId] ?? null}
          isRevealing={props.revealingUserVoucherId === item.userVoucherId}
          onRevealAndCopy={props.onRevealAndCopy}
        />
      ))}
    </div>
  );
};

/**
 * Renders the compact confirmation and post-redemption modal (`size="sm"`) for exchanging coins for a voucher.
 *
 * @param props - Selected voucher, redeemed result, balance, loading/error states, and action callbacks.
 * @returns Controlled confirmation modal dialog.
 */
const RedeemConfirmModal = (props: {
  voucher: PublicVoucherItemDto | null;
  redeemedOutcome: RedeemVoucherResponseDto | null;
  revealedCode: string | null;
  availableCoin: number;
  isRedeeming: boolean;
  isRevealing: boolean;
  redeemError: string | null;
  onConfirm: () => void;
  onCopyRedeemedCode: () => void;
  onGoToVault: () => void;
  onClose: () => void;
}) => {
  const isOpen = props.voucher !== null;
  const costCoin = props.voucher?.costCoin ?? 0;
  const balanceAfter = Math.max(0, props.availableCoin - costCoin);
  const displayedRedeemedCode = props.redeemedOutcome
    ? (props.revealedCode ?? props.redeemedOutcome.code ?? props.redeemedOutcome.maskedCode)
    : '';

  return (
    <Modal
      isOpen={isOpen}
      onClose={props.onClose}
      size="sm"
      title={props.redeemedOutcome ? 'Đổi voucher thành công' : 'Xác nhận đổi voucher'}
    >
      {props.redeemedOutcome ? (
        <div className="flex flex-col gap-4">
          <p className="text-sm font-semibold text-gm-ink">{props.redeemedOutcome.title}</p>

          <div className="rounded-xl border border-dashed border-gm-outline bg-gm-canvas px-4 py-3 text-center font-mono text-base font-bold tracking-widest text-gm-ink">
            {displayedRedeemedCode}
          </div>

          <div className="flex flex-col gap-2">
            <Button
              variant="primary"
              size="md"
              fullWidth
              isLoading={props.isRevealing}
              loadingText="Đang mở mã..."
              leftIcon={<AppIcon name="copy" size={16} />}
              onClick={props.onCopyRedeemedCode}
            >
              Sao chép mã voucher
            </Button>
            <Button variant="secondary" size="md" fullWidth onClick={props.onGoToVault}>
              Xem trong Kho của tôi
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {props.voucher && (
            <div>
              <p className="text-base font-bold text-gm-ink">{props.voucher.title}</p>
              <p className="mt-1 text-xs font-semibold text-gm-ink-muted">
                {buildCatalogSubtitle(props.voucher)}
              </p>
            </div>
          )}

          {props.redeemError && <InlineAlert variant="error" message={props.redeemError} />}

          <div className="flex flex-col gap-2 rounded-xl border border-gm-outline bg-gm-canvas p-3.5 text-sm">
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-gm-ink-muted">Giá đổi</span>
              <span className="font-bold text-gm-ink tabular-nums">
                {`${formatCoinAmount(costCoin)} xu`}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium text-gm-ink-muted">Số dư hiện tại</span>
              <span className="font-bold text-gm-ink tabular-nums">
                {`${formatCoinAmount(props.availableCoin)} xu`}
              </span>
            </div>
            <div className="flex items-center justify-between gap-2 border-t border-gm-outline pt-2">
              <span className="font-semibold text-gm-ink">Số dư sau khi đổi</span>
              <span className="font-extrabold text-gm-primary-ink tabular-nums">
                {`${formatCoinAmount(balanceAfter)} xu`}
              </span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2">
            <Button variant="secondary" size="md" onClick={props.onClose}>
              Hủy
            </Button>
            <Button
              variant="primary"
              size="md"
              isLoading={props.isRedeeming}
              loadingText="Đang đổi..."
              disabled={props.availableCoin < costCoin}
              onClick={props.onConfirm}
            >
              Xác nhận đổi
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
};

/**
 * Dedicated `/doi-voucher` Rewards & Voucher Exchange Center view (Figma `11:2806`),
 * combining the Coin Voucher Exchange Catalog (`Đổi bằng xu`) and Personal Voucher Vault (`Kho của tôi`)
 * with URL query syncing (`?tab=vault&source=...`).
 *
 * @returns Full-page Voucher Center component.
 */
export const VoucherCenterView = () => {
  const router = useRouter();
  const searchParams = useSearchParams();
  const dispatch = useAppDispatch();

  const tabParam = searchParams.get('tab');
  const sourceParam = searchParams.get('source');
  const urlTab: VoucherCenterTab = tabParam === 'vault' ? 'vault' : 'catalog';

  const [tabOverride, setTabOverride] = useState<{
    baseParam: string | null;
    tab: VoucherCenterTab;
  } | null>(null);
  const [searchDraft, setSearchDraft] = useState('');
  const [confirmVoucher, setConfirmVoucher] = useState<PublicVoucherItemDto | null>(null);
  const [redeemedOutcome, setRedeemedOutcome] = useState<RedeemVoucherResponseDto | null>(null);

  const activeTab: VoucherCenterTab =
    tabOverride && tabOverride.baseParam === tabParam ? tabOverride.tab : urlTab;

  const wallet = useAppSelector((state) => state.wallet.wallet);
  const authCoinBalance = useAppSelector((state) => state.auth.user?.coinBalance);
  const availableCoin = wallet?.availableCoin ?? authCoinBalance ?? 0;

  const catalogItems = useAppSelector((state) => state.referralVoucher.catalogItems);
  const catalogMeta = useAppSelector((state) => state.referralVoucher.catalogMeta);
  const catalogFilters = useAppSelector((state) => state.referralVoucher.catalogFilters);
  const catalogStatus = useAppSelector((state) => state.referralVoucher.catalogStatus);
  const catalogError = useAppSelector((state) => state.referralVoucher.catalogError);

  const myVoucherItems = useAppSelector((state) => state.referralVoucher.myVoucherItems);
  const myVouchersMeta = useAppSelector((state) => state.referralVoucher.myVouchersMeta);
  const myVouchersSummary = useAppSelector((state) => state.referralVoucher.myVouchersSummary);
  const myVouchersFilters = useAppSelector((state) => state.referralVoucher.myVouchersFilters);
  const myVouchersStatus = useAppSelector((state) => state.referralVoucher.myVouchersStatus);
  const myVouchersError = useAppSelector((state) => state.referralVoucher.myVouchersError);

  const redeemStatus = useAppSelector((state) => state.referralVoucher.redeemStatus);
  const redeemError = useAppSelector((state) => state.referralVoucher.redeemError);
  const revealingUserVoucherId = useAppSelector(
    (state) => state.referralVoucher.revealingUserVoucherId,
  );
  const revealedCodesByUserVoucherId = useAppSelector(
    (state) => state.referralVoucher.revealedCodesByUserVoucherId,
  );

  useEffect(() => {
    void dispatch(fetchWalletOverview());
  }, [dispatch]);

  useEffect(() => {
    const normalizedSource = sourceParam?.trim().toUpperCase();
    const parsedSource = OwnedVoucherChannelFilterSchema.safeParse(normalizedSource);
    if (parsedSource.success && parsedSource.data !== 'ALL') {
      dispatch(setMyVouchersFilters({ channel: parsedSource.data, status: 'ALL', page: 1 }));
    }
  }, [dispatch, sourceParam]);

  useEffect(() => {
    void dispatch(fetchPublicVouchers(buildCatalogQuery(catalogFilters, availableCoin)));
  }, [availableCoin, catalogFilters, dispatch]);

  useEffect(() => {
    void dispatch(fetchMyVouchers(buildVaultQuery(myVouchersFilters)));
  }, [dispatch, myVouchersFilters]);

  const ownedCount = myVouchersSummary?.totalAll ?? myVouchersMeta.total;
  const activeVaultFilter = resolveActiveVaultQuickFilter(myVouchersFilters);

  const handleSelectTab = (nextTab: VoucherCenterTab) => {
    setTabOverride({ baseParam: tabParam, tab: nextTab });
    const nextUrl = nextTab === 'vault' ? '/doi-voucher?tab=vault' : '/doi-voucher';
    router.replace(nextUrl, { scroll: false });
  };

  const handleResetCatalogFilters = () => {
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

  const handleSelectVaultQuickFilter = (key: VaultQuickFilterKey) => {
    if (key === 'USABLE') {
      dispatch(setMyVouchersFilters({ status: 'ISSUED', channel: 'ALL', page: 1 }));
      return;
    }
    if (key === 'WALLET_EXCHANGE' || key === 'LUCKY_SPIN') {
      dispatch(setMyVouchersFilters({ status: 'ALL', channel: key, page: 1 }));
      return;
    }
    dispatch(setMyVouchersFilters({ status: 'ALL', channel: 'ALL', page: 1 }));
  };

  const handleConfirmRedeem = async () => {
    if (!confirmVoucher) {
      return;
    }
    const targetId = confirmVoucher.voucherId || confirmVoucher.id;
    try {
      const payload = await dispatch(executeRedeemVoucher({ voucherId: targetId })).unwrap();
      dispatch(syncWalletBalances(payload.walletBalance));
      dispatch(updateCoinBalance(payload.walletBalance.availableCoin));
      setRedeemedOutcome(payload);
      toast.success('Đổi voucher thành công', {
        message: `Đã lưu "${payload.title}" vào Kho của tôi.`,
      });
      void dispatch(fetchWalletOverview());
      void dispatch(fetchMyVouchers({ page: 1, limit: PAGE_LIMIT }));
    } catch {
      // Slice stores redeemError for inline modal feedback.
    }
  };

  const handleRevealAndCopyVoucher = async (target: {
    voucherId: string;
    userVoucherId: string;
    code: string | null;
    codeRevealed: boolean;
  }) => {
    const cachedCode = revealedCodesByUserVoucherId[target.userVoucherId];
    const existingCode = cachedCode ?? (target.codeRevealed ? target.code : null);

    if (existingCode) {
      await copyCodeSafely(existingCode);
      toast.success('Đã sao chép mã voucher', { message: existingCode });
      return;
    }

    try {
      const revealed = await dispatch(
        fetchRevealedVoucherCode({
          voucherId: target.voucherId,
          userVoucherId: target.userVoucherId,
        }),
      ).unwrap();

      if (revealed.code) {
        await copyCodeSafely(revealed.code);
        toast.success('Đã hiện & sao chép mã voucher', { message: revealed.code });
      }
    } catch {
      // Slice stores revealError when code reveal fails.
    }
  };

  const handleCloseConfirmModal = () => {
    setConfirmVoucher(null);
    setRedeemedOutcome(null);
    dispatch(clearVoucherFeedback());
  };

  const redeemedRevealedCode = redeemedOutcome
    ? (revealedCodesByUserVoucherId[redeemedOutcome.userVoucherId] ?? null)
    : null;

  return (
    <div className={CLIENT_BILLING_CONTAINER_CLASS}>
      <UserPageHeader
        title="Đổi Voucher bằng Xu"
        actions={
          <>
            <Badge variant="warning" className="border border-gm-outline px-3 py-1 text-xs">
              {`Số dư: ${formatCoinAmount(availableCoin)} xu`}
            </Badge>
            <Button href="/vi-xu" variant="secondary" size="sm">
              ← Ví xu
            </Button>
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <Chip
          tone="filter"
          selectedTone="primary"
          isSelected={activeTab === 'catalog'}
          onClick={() => {
            handleSelectTab('catalog');
          }}
        >
          Đổi bằng xu
        </Chip>

        <Chip
          tone="filter"
          selectedTone="primary"
          isSelected={activeTab === 'vault'}
          onClick={() => {
            handleSelectTab('vault');
          }}
        >
          {`Kho của tôi (${ownedCount})`}
        </Chip>
      </div>

      {activeTab === 'catalog' ? (
        <section className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center gap-2.5">
            <SearchInput
              variant="minimal"
              value={searchDraft}
              placeholder="Tìm voucher hoặc thương hiệu..."
              onChange={(event) => {
                setSearchDraft(event.target.value);
              }}
              onSubmit={() => {
                dispatch(setCatalogFilters({ search: searchDraft.trim() }));
              }}
              className="h-10 min-w-56 flex-1 border border-gm-outline bg-white hover:bg-white sm:max-w-xs"
            />

            <div className="flex flex-wrap items-center gap-2">
              {SOURCE_FILTERS.map((option) => (
                <Chip
                  key={option.value}
                  tone="filter"
                  selectedTone="primary"
                  isSelected={catalogFilters.sourceType === option.value}
                  onClick={() => {
                    const parsed = VoucherSourceFilterSchema.safeParse(option.value);
                    if (parsed.success) {
                      dispatch(setCatalogFilters({ sourceType: parsed.data }));
                    }
                  }}
                >
                  {option.label}
                </Chip>
              ))}

              <Chip
                tone="filter"
                selectedTone="primary"
                isSelected={catalogFilters.affordableOnly}
                onClick={() => {
                  dispatch(setCatalogFilters({ affordableOnly: !catalogFilters.affordableOnly }));
                }}
              >
                Đủ xu đổi
              </Chip>
            </div>
          </div>

          {catalogError && (
            <InlineAlert
              variant="error"
              title="Không thể tải danh sách voucher"
              message={catalogError}
              actionLabel="Thử lại"
              onActionClick={() => {
                void dispatch(
                  fetchPublicVouchers(buildCatalogQuery(catalogFilters, availableCoin)),
                );
              }}
              onClose={() => {
                dispatch(clearVoucherFeedback());
              }}
            />
          )}

          <CatalogGridBody
            isLoading={catalogStatus === 'loading'}
            items={catalogItems}
            availableCoin={availableCoin}
            onResetFilters={handleResetCatalogFilters}
            onRedeemClick={(item) => {
              dispatch(clearVoucherFeedback());
              setRedeemedOutcome(null);
              setConfirmVoucher(item);
            }}
          />

          <VoucherPaginationBar
            meta={catalogMeta}
            isLoading={catalogStatus === 'loading'}
            onChangePage={(page) => {
              dispatch(setCatalogFilters({ page }));
            }}
          />
        </section>
      ) : (
        <section className="flex flex-col gap-5">
          <div className="flex flex-wrap items-center gap-2">
            {VAULT_FILTERS.map((option) => (
              <Chip
                key={option.key}
                tone="filter"
                selectedTone="primary"
                isSelected={activeVaultFilter === option.key}
                onClick={() => {
                  handleSelectVaultQuickFilter(option.key);
                }}
              >
                {option.label}
              </Chip>
            ))}
          </div>

          {myVouchersError && (
            <InlineAlert
              variant="error"
              title="Không thể tải kho voucher"
              message={myVouchersError}
              actionLabel="Thử lại"
              onActionClick={() => {
                void dispatch(fetchMyVouchers(buildVaultQuery(myVouchersFilters)));
              }}
              onClose={() => {
                dispatch(clearVoucherFeedback());
              }}
            />
          )}

          <VaultGridBody
            isLoading={myVouchersStatus === 'loading'}
            items={myVoucherItems}
            revealedCodesByUserVoucherId={revealedCodesByUserVoucherId}
            revealingUserVoucherId={revealingUserVoucherId}
            onRevealAndCopy={(item) => {
              void handleRevealAndCopyVoucher(item);
            }}
            onSwitchToCatalog={() => {
              handleSelectTab('catalog');
            }}
          />

          <VoucherPaginationBar
            meta={myVouchersMeta}
            isLoading={myVouchersStatus === 'loading'}
            onChangePage={(page) => {
              dispatch(setMyVouchersFilters({ page }));
            }}
          />
        </section>
      )}

      <RedeemConfirmModal
        voucher={confirmVoucher}
        redeemedOutcome={redeemedOutcome}
        revealedCode={redeemedRevealedCode}
        availableCoin={availableCoin}
        isRedeeming={redeemStatus === 'loading'}
        isRevealing={
          redeemedOutcome !== null && revealingUserVoucherId === redeemedOutcome.userVoucherId
        }
        redeemError={redeemError}
        onConfirm={() => {
          void handleConfirmRedeem();
        }}
        onCopyRedeemedCode={() => {
          if (redeemedOutcome) {
            void handleRevealAndCopyVoucher(redeemedOutcome);
          }
        }}
        onGoToVault={() => {
          handleCloseConfirmModal();
          handleSelectTab('vault');
        }}
        onClose={handleCloseConfirmModal}
      />
    </div>
  );
};
