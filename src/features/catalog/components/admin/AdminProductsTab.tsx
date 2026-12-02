/**
 * Tab 1 Admin Portal: Danh sách Kho sản phẩm, lọc trạng thái, đổi trạng thái nhanh & Slide-over Drawer (M03).
 */

'use client';

import { useTranslations } from 'next-intl';
import Image from 'next/image';
import { useState } from 'react';
import { EditIcon, GiftIcon, PlusIcon, SearchIcon, TrashIcon } from '@/components/icons';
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
import { AdminProductDrawer } from './AdminProductDrawer';

const STATUS_BADGE_MAP: Record<ProductStatus, string> = {
  ACTIVE: 'bg-[#ECFDF5] text-[#15803D]',
  OUT_OF_STOCK: 'bg-[#FDF3D8] text-[#7A5300]',
  HIDDEN: 'bg-[#F3EFE6] text-[#7D828A]',
};

const parseProductStatus = (raw: string): ProductStatus => {
  if (raw === 'OUT_OF_STOCK' || raw === 'HIDDEN') {
    return raw;
  }
  return 'ACTIVE';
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
  const t = useTranslations('AdminCatalog');

  if (props.isLoading && props.products.length === 0) {
    return (
      <tr>
        <td colSpan={7} className="px-4 py-10 text-center text-xs font-semibold text-[#7D828A]">
          {t('loading_label')}
        </td>
      </tr>
    );
  }

  if (props.products.length === 0) {
    return (
      <tr>
        <td colSpan={7} className="px-4 py-10 text-center text-xs font-semibold text-[#7D828A]">
          {t('products_empty')}
        </td>
      </tr>
    );
  }

  return (
    <>
      {props.products.map((product) => (
        <tr key={product.id} className="transition-colors hover:bg-[#FCF9F2]/70">
          <td aria-label={product.name} className="px-4 py-3">
            <div className="flex items-center gap-3">
              <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#ECE6DA] bg-[#FCF9F2]">
                {product.thumbnailUrl ? (
                  <Image
                    src={product.thumbnailUrl}
                    alt={product.name}
                    fill
                    className="object-cover"
                    unoptimized
                  />
                ) : (
                  <GiftIcon size={20} className="text-[#7D828A]" />
                )}
              </div>
              <div className="max-w-xs min-w-0">
                <p className="truncate font-bold text-[#23272D]">{product.name}</p>
                <p className="truncate text-xs text-[#D95D4C] italic">
                  “{product.customMeaningText}”
                </p>
              </div>
            </div>
          </td>
          <td className="px-3 py-3 font-mono text-xs font-bold text-[#4B5058]">{product.sku}</td>
          <td className="px-3 py-3 text-xs font-semibold text-[#4B5058]">
            {formatMerchantDisplayName(product.merchantSource)}
          </td>
          <td className="px-3 py-3 text-right font-extrabold text-[#23272D]">
            {formatCurrencyVnd(product.price)}
          </td>
          <td className="px-3 py-3 text-right font-bold text-[#EF6B5B]">
            {product.clickCount.toLocaleString('vi-VN')}
          </td>
          <td className="px-3 py-3">
            <select
              aria-label={`${t('col_status')} ${product.sku}`}
              value={product.status}
              onChange={(e) => {
                props.onChangeStatus(product.id, parseProductStatus(e.target.value));
              }}
              className={`cursor-pointer rounded-full px-2.5 py-1 text-[11px] font-extrabold outline-none ${STATUS_BADGE_MAP[product.status]}`}
            >
              <option value="ACTIVE">ACTIVE</option>
              <option value="OUT_OF_STOCK">OUT_OF_STOCK</option>
              <option value="HIDDEN">HIDDEN</option>
            </select>
          </td>
          <td className="px-4 py-3 text-right">
            <div className="inline-flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  props.onEdit(product);
                }}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#ECE6DA] bg-white text-[#23272D] hover:border-[#EF6B5B] hover:text-[#EF6B5B]"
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
                  className="cursor-pointer rounded-lg bg-[#C83E3B] px-2.5 py-1 text-[11px] font-bold text-white"
                >
                  {t('confirm_delete_button')}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    props.onRequestDelete(product.id);
                  }}
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#ECE6DA] bg-white text-[#C83E3B] hover:border-[#C83E3B] hover:bg-[#FEF2F2]"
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
 * Hiển thị bảng quản lý Kho sản phẩm kèm tìm kiếm, lọc trạng thái và ngăn kéo Live Preview.
 *
 * @param props - Danh sách sản phẩm/tag/ý nghĩa và các hàm gọi API CRUD.
 * @returns Giao diện Tab 1 Kho sản phẩm.
 */
export const AdminProductsTab = (props: {
  products: CatalogProductItem[];
  tags: CatalogTagSummary[];
  meanings: CatalogMeaningSummary[];
  isLoading: boolean;
  onCreateProduct: (payload: CreateProductPayload) => Promise<void>;
  onUpdateProduct: (id: number, payload: UpdateProductPayload) => Promise<void>;
  onChangeStatus: (id: number, status: ProductStatus) => Promise<void>;
  onDeleteProduct: (id: number) => Promise<void>;
  onOpenCsvTab: () => void;
}) => {
  const t = useTranslations('AdminCatalog');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | ProductStatus>('ALL');
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<CatalogProductItem | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null);

  const normalizedQuery = searchQuery.trim().toLowerCase();
  const filteredProducts = props.products.filter((item) => {
    if (statusFilter !== 'ALL' && item.status !== statusFilter) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }
    return (
      item.name.toLowerCase().includes(normalizedQuery) ||
      item.sku.toLowerCase().includes(normalizedQuery) ||
      item.merchantSource.toLowerCase().includes(normalizedQuery)
    );
  });

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col justify-between gap-3 rounded-[24px] border border-[#ECE6DA] bg-white p-4 shadow-xs lg:flex-row lg:items-center">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="relative min-w-[220px] flex-1">
            <SearchIcon
              size={16}
              className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-[#7D828A]"
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
              }}
              placeholder={t('products_search_placeholder')}
              className="h-10 w-full rounded-full border border-[#ECE6DA] bg-[#FCF9F2] pr-4 pl-9 text-xs font-medium text-[#23272D] outline-none focus:border-[#EF6B5B] focus:bg-white"
            />
          </div>

          <div className="flex flex-wrap gap-1.5">
            {(['ALL', 'ACTIVE', 'OUT_OF_STOCK', 'HIDDEN'] as const).map((statusOption) => (
              <button
                key={statusOption}
                type="button"
                onClick={() => {
                  setStatusFilter(statusOption);
                }}
                className={`cursor-pointer rounded-full px-3 py-1.5 text-xs font-bold transition-colors ${
                  statusFilter === statusOption
                    ? 'bg-[#23272D] text-white'
                    : 'bg-[#FCF9F2] text-[#4B5058] hover:bg-[#F3EFE6]'
                }`}
              >
                {statusOption === 'ALL' ? t('status_all') : statusOption}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={props.onOpenCsvTab}
            className="cursor-pointer rounded-full border border-[#ECE6DA] bg-[#FCF9F2] px-4 py-2 text-xs font-bold text-[#23272D] hover:border-[#EF6B5B] hover:bg-[#FDE8E1]"
          >
            {t('tab_import')}
          </button>
          <button
            type="button"
            onClick={() => {
              setEditingProduct(null);
              setDrawerOpen(true);
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#EF6B5B] px-4 py-2 text-xs font-extrabold text-white shadow-xs hover:bg-[#D95D4C]"
          >
            <PlusIcon size={15} />
            <span>{t('add_product_button')}</span>
          </button>
        </div>
      </div>

      <div className="overflow-hidden rounded-[24px] border border-[#ECE6DA] bg-white shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-[#ECE6DA] bg-[#FCF9F2] text-[11px] font-extrabold text-[#7D828A] uppercase">
                <th className="px-4 py-3.5">{t('col_product')}</th>
                <th className="px-3 py-3.5">{t('col_sku')}</th>
                <th className="px-3 py-3.5">{t('col_merchant')}</th>
                <th className="px-3 py-3.5 text-right">{t('col_price')}</th>
                <th className="px-3 py-3.5 text-right">{t('col_clicks')}</th>
                <th className="px-3 py-3.5">{t('col_status')}</th>
                <th className="px-4 py-3.5 text-right">{t('col_actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#ECE6DA]">
              <AdminProductsTableBody
                products={filteredProducts}
                isLoading={props.isLoading}
                confirmDeleteId={confirmDeleteId}
                onEdit={(product) => {
                  setEditingProduct(product);
                  setDrawerOpen(true);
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

      {drawerOpen && (
        <AdminProductDrawer
          editingProduct={editingProduct}
          tags={props.tags}
          meanings={props.meanings}
          onClose={() => {
            setDrawerOpen(false);
          }}
          onCreate={props.onCreateProduct}
          onUpdate={props.onUpdateProduct}
        />
      )}
    </div>
  );
};
