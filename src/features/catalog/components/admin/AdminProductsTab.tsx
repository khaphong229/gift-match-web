/**
 * Bảng quản lý Kho sản phẩm & Quà (/admin/products — Figma 17:1004).
 *
 * Gồm thanh lọc sàn TMĐT (FilterPill), ô tìm kiếm bên phải, bảng 7 cột chuẩn Figma,
 * phân trang 10 dòng/trang và ngăn kéo thêm/sửa sản phẩm.
 */

'use client';

import Image from 'next/image';
import { useState } from 'react';
import { EditIcon, GiftIcon, SearchIcon, TrashIcon } from '@/components/icons';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';
import type {
  CatalogMeaningSummary,
  CatalogProductItem,
  CatalogTagSummary,
  CreateProductPayload,
  ProductStatus,
  UpdateProductPayload,
} from '../../types';
import { formatMerchantDisplayName } from '../../utils/catalogHelpers';
import { createCatalogTranslator } from '../../utils/catalogText';
import { AdminProductDrawer } from './AdminProductDrawer';

const t = createCatalogTranslator('AdminCatalog');

const PAGE_SIZE = 10;

const STATUS_STYLE_MAP: Record<ProductStatus, string> = {
  ACTIVE: 'bg-gm-success-soft text-gm-success',
  OUT_OF_STOCK: 'bg-gm-coin-soft text-gm-coin-ink',
  HIDDEN: 'bg-gm-surface-muted text-gm-ink-muted',
};

const parseProductStatus = (raw: string): ProductStatus => {
  if (raw === 'OUT_OF_STOCK' || raw === 'HIDDEN') {
    return raw;
  }
  return 'ACTIVE';
};

const computeAiScore = (rating: number): string => {
  const scaled = Math.min(9.9, Math.max(8, rating * 2));
  return `${scaled.toFixed(1)} /10`;
};

const buildPageList = (currentPage: number, totalPages: number): (number | 'ellipsis')[] => {
  if (totalPages <= 5) {
    return Array.from({ length: totalPages }, (_, idx) => idx + 1);
  }
  if (currentPage <= 3) {
    return [1, 2, 3, 'ellipsis', totalPages];
  }
  if (currentPage >= totalPages - 2) {
    return [1, 'ellipsis', totalPages - 2, totalPages - 1, totalPages];
  }
  return [1, 'ellipsis', currentPage, 'ellipsis', totalPages];
};

const AdminProductsTableBody = (props: {
  products: CatalogProductItem[];
  isLoading: boolean;
  confirmDeleteId: number | null;
  onEdit: (product: CatalogProductItem) => void;
  onChangeStatus: (id: number, status: ProductStatus) => void;
  onRequestDelete: (id: number) => void;
  onConfirmDelete: (id: number) => void;
}) => {
  if (props.isLoading && props.products.length === 0) {
    return (
      <tr>
        <td colSpan={7} className="px-5 py-10 text-center text-xs font-semibold text-gm-ink-muted">
          {t('loading_label')}
        </td>
      </tr>
    );
  }

  if (props.products.length === 0) {
    return (
      <tr>
        <td colSpan={7} className="px-5 py-10 text-center text-xs font-semibold text-gm-ink-muted">
          {t('products_empty')}
        </td>
      </tr>
    );
  }

  return (
    <>
      {props.products.map((product) => (
        <tr key={product.id} className="transition-colors hover:bg-gm-canvas/70">
          <td aria-label={product.name} className="px-[18px] py-3">
            <div className="flex items-center gap-3">
              <div className="relative flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-gm-outline bg-gm-canvas">
                {product.thumbnailUrl ? (
                  <Image
                    src={product.thumbnailUrl}
                    alt={product.name}
                    fill
                    className="object-cover"
                    unoptimized
                  />
                ) : (
                  <GiftIcon size={18} className="text-gm-ink-muted" />
                )}
              </div>
              <div className="max-w-[260px] min-w-0">
                <p className="truncate text-sm font-medium text-gm-ink">{product.name}</p>
                <p className="truncate font-mono text-[11px] text-gm-ink-muted">{product.sku}</p>
              </div>
            </div>
          </td>
          <td className="px-3 py-3 text-sm font-medium text-gm-ink">
            {formatMerchantDisplayName(product.merchantSource)}
          </td>
          <td className="px-3 py-3 text-sm font-medium text-gm-ink tabular-nums">
            {formatCurrencyVnd(product.price)}
          </td>
          <td className="px-3 py-3 text-sm font-medium text-gm-ink tabular-nums">
            {computeAiScore(product.rating)}
          </td>
          <td className="px-3 py-3 text-[13px] font-semibold text-gm-primary-ink tabular-nums">
            {product.clickCount.toLocaleString('vi-VN')}
          </td>
          <td className="px-3 py-3">
            <select
              aria-label={`${t('col_status')} ${product.sku}`}
              value={product.status}
              onChange={(e) => {
                props.onChangeStatus(product.id, parseProductStatus(e.target.value));
              }}
              className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-bold outline-none ${STATUS_STYLE_MAP[product.status]}`}
            >
              <option value="ACTIVE">Đang bán</option>
              <option value="OUT_OF_STOCK">Tạm hết</option>
              <option value="HIDDEN">Chờ duyệt</option>
            </select>
          </td>
          <td className="px-[18px] py-3 text-right">
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  props.onEdit(product);
                }}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-gm-outline bg-white text-gm-ink transition-colors hover:border-gm-primary hover:text-gm-primary-ink"
                aria-label={`${t('edit_action')} ${product.name}`}
              >
                <EditIcon size={14} />
              </button>
              {props.confirmDeleteId === product.id ? (
                <button
                  type="button"
                  onClick={() => {
                    props.onConfirmDelete(product.id);
                  }}
                  className="cursor-pointer rounded-lg bg-gm-error px-2.5 py-1 text-[11px] font-bold text-white"
                >
                  {t('confirm_delete_button')}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    props.onRequestDelete(product.id);
                  }}
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-gm-outline bg-white text-gm-error transition-colors hover:border-gm-error hover:bg-gm-error-soft"
                  aria-label={`${t('delete_action')} ${product.name}`}
                >
                  <TrashIcon size={14} />
                </button>
              )}
            </div>
          </td>
        </tr>
      ))}
    </>
  );
};

/**
 * Hiển thị thanh lọc sàn TMĐT + ô tìm kiếm, bảng sản phẩm 7 cột và thanh phân trang chuẩn Figma 17:1004.
 *
 * @param props - Danh sách sản phẩm/tag/ý nghĩa, cờ mở drawer và các callback CRUD.
 * @returns Khu vực quản lý bảng sản phẩm Admin 03.
 */
export const AdminProductsTab = (props: {
  products: CatalogProductItem[];
  tags: CatalogTagSummary[];
  meanings: CatalogMeaningSummary[];
  isLoading: boolean;
  createTrigger?: number;
  onCreateProduct: (payload: CreateProductPayload) => Promise<void>;
  onUpdateProduct: (id: number, payload: UpdateProductPayload) => Promise<void>;
  onChangeStatus: (id: number, status: ProductStatus) => Promise<void>;
  onDeleteProduct: (id: number) => Promise<void>;
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [merchantFilter, setMerchantFilter] = useState<string>('ALL');
  const [currentPage, setCurrentPage] = useState(1);
  const [drawerState, setDrawerState] = useState<{
    open: boolean;
    editing: CatalogProductItem | null;
    handledTrigger: number;
  }>({ open: false, editing: null, handledTrigger: 0 });
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const incomingTrigger = props.createTrigger ?? 0;
  const isDrawerOpen = drawerState.open || incomingTrigger > drawerState.handledTrigger;
  const editingProduct = incomingTrigger > drawerState.handledTrigger ? null : drawerState.editing;

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredProducts = props.products.filter((item) => {
    if (merchantFilter !== 'ALL' && item.merchantSource.toUpperCase() !== merchantFilter) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }
    return (
      item.name.toLowerCase().includes(normalizedQuery) ||
      item.sku.toLowerCase().includes(normalizedQuery) ||
      item.merchantSource.toLowerCase().includes(normalizedQuery) ||
      item.customMeaningText.toLowerCase().includes(normalizedQuery)
    );
  });

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const pageItems = filteredProducts.slice(startIdx, startIdx + PAGE_SIZE);
  const startLabel = filteredProducts.length === 0 ? 0 : startIdx + 1;
  const endLabel = Math.min(filteredProducts.length, startIdx + PAGE_SIZE);
  const pageNumbers = buildPageList(safePage, totalPages);

  const merchantPills = [
    { id: 'ALL', label: `Tất cả (${props.products.length})` },
    { id: 'SHOPEE', label: 'Shopee' },
    { id: 'TIKTOK', label: 'TikTok Shop' },
    { id: 'LAZADA', label: 'Lazada' },
  ];

  return (
    <div className="flex flex-col gap-5">
      {/* Hàng lọc Sàn TMĐT bên trái + Ô tìm kiếm bên phải (Figma 17:1087) */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {merchantPills.map((pill) => {
            const isActive = merchantFilter === pill.id;
            return (
              <button
                key={pill.id}
                type="button"
                onClick={() => {
                  setMerchantFilter(pill.id);
                  setCurrentPage(1);
                }}
                className={`inline-flex h-[34px] cursor-pointer items-center rounded-full border px-3.5 text-xs transition-colors ${
                  isActive
                    ? 'border-gm-primary bg-gm-primary-soft font-bold text-gm-primary-ink'
                    : 'border-gm-outline bg-white font-semibold text-gm-ink-secondary hover:border-gm-primary/50 hover:text-gm-ink'
                }`}
              >
                {pill.label}
              </button>
            );
          })}
        </div>

        <div className="flex h-[42px] w-full items-center gap-2 rounded-full border border-gm-outline bg-white px-3.5 transition-colors focus-within:border-gm-primary sm:w-[280px]">
          <SearchIcon size={16} className="shrink-0 text-gm-ink-muted" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setSearchQuery(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Tìm quà theo tên, sở thích..."
            className="w-full bg-transparent text-xs font-semibold text-gm-ink placeholder-gm-ink-muted outline-none"
          />
        </div>
      </div>

      {/* Bảng 7 cột chuẩn Figma 17:1102 */}
      <div className="overflow-hidden rounded-[24px] border border-gm-outline bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-gm-outline bg-gm-canvas text-xs font-semibold text-gm-ink-muted">
                <th className="px-[18px] py-3">Tên sản phẩm</th>
                <th className="px-3 py-3">Sàn TMĐT</th>
                <th className="px-3 py-3">Giá bán</th>
                <th className="px-3 py-3">Điểm AI</th>
                <th className="px-3 py-3 text-gm-ink-secondary">Lượt click</th>
                <th className="px-3 py-3">Trạng thái</th>
                <th className="px-[18px] py-3 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gm-outline">
              <AdminProductsTableBody
                products={pageItems}
                isLoading={props.isLoading}
                confirmDeleteId={confirmDeleteId}
                onEdit={(product) => {
                  setDrawerState({
                    open: true,
                    editing: product,
                    handledTrigger: incomingTrigger,
                  });
                }}
                onChangeStatus={(id, status) => {
                  void props.onChangeStatus(id, status);
                }}
                onRequestDelete={(id) => {
                  setConfirmDeleteId(id);
                }}
                onConfirmDelete={(id) => {
                  setConfirmDeleteId(null);
                  void props.onDeleteProduct(id);
                }}
              />
            </tbody>
          </table>
        </div>
      </div>

      {/* Thanh phân trang chuẩn Figma 17:1190 */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-gm-outline bg-white px-5 py-3">
        <span className="text-xs font-semibold text-gm-ink-muted">
          Hiển thị {startLabel}–{endLabel} trong {filteredProducts.length} mục
        </span>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => {
              setCurrentPage(Math.max(1, safePage - 1));
            }}
            aria-label="Trang trước"
            className="inline-flex h-[30px] min-w-[30px] cursor-pointer items-center justify-center rounded-[12px] border border-gm-outline bg-gm-canvas px-2 text-xs font-bold text-gm-ink hover:border-gm-primary disabled:cursor-not-allowed disabled:opacity-40"
          >
            ‹
          </button>
          {pageNumbers.map((entry, idx) =>
            entry === 'ellipsis' ? (
              <span
                key={`ellipsis-${idx}`}
                className="inline-flex h-[30px] min-w-[24px] items-center justify-center text-xs font-bold text-gm-ink-muted"
              >
                …
              </span>
            ) : (
              <button
                key={entry}
                type="button"
                onClick={() => {
                  setCurrentPage(entry);
                }}
                aria-current={entry === safePage ? 'page' : undefined}
                className={`inline-flex h-[30px] min-w-[30px] cursor-pointer items-center justify-center rounded-[12px] border px-2 text-xs font-bold transition-colors ${
                  entry === safePage
                    ? 'border-gm-primary bg-gm-primary text-white'
                    : 'border-gm-outline bg-gm-canvas text-gm-ink hover:border-gm-primary'
                }`}
              >
                {entry}
              </button>
            ),
          )}
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => {
              setCurrentPage(Math.min(totalPages, safePage + 1));
            }}
            aria-label="Trang sau"
            className="inline-flex h-[30px] min-w-[30px] cursor-pointer items-center justify-center rounded-[12px] border border-gm-outline bg-gm-canvas px-2 text-xs font-bold text-gm-ink hover:border-gm-primary disabled:cursor-not-allowed disabled:opacity-40"
          >
            ›
          </button>
        </div>
      </div>

      {isDrawerOpen && (
        <AdminProductDrawer
          editingProduct={editingProduct}
          tags={props.tags}
          meanings={props.meanings}
          onClose={() => {
            setDrawerState({
              open: false,
              editing: null,
              handledTrigger: incomingTrigger,
            });
          }}
          onCreate={props.onCreateProduct}
          onUpdate={props.onUpdateProduct}
        />
      )}
    </div>
  );
};
