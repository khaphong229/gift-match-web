/**
 * Màn hình Admin 03 / Quản lý sản phẩm & Quà (/admin/products — Figma 17:1004).
 *
 * Bỏ khung banner & 5-tab cũ; gom 3 hành động (Import CSV, Đồng bộ Affiliate, + Thêm sản phẩm)
 * ngay trên header chuẩn Figma và mở Import CSV / Đồng bộ Affiliate qua Modal.
 */

'use client';

import { useEffect, useState } from 'react';
import { PlusIcon, RefreshIcon } from '@/components/icons';
import { InlineAlert, Modal } from '@/components/ui';
import { catalogApi } from '../../services/catalogApi';
import type {
  CatalogMeaningSummary,
  CatalogProductItem,
  CatalogTagSummary,
  CreateProductPayload,
  ProductStatus,
  UpdateProductPayload,
} from '../../types';
import { resolveCatalogErrorMessage } from '../../utils/catalogHelpers';
import { createCatalogTranslator } from '../../utils/catalogText';
import { AdminAffiliateApiSyncCard } from './AdminAffiliateApiSyncCard';
import { AdminCsvImportTab } from './AdminCsvImportTab';
import { AdminProductsTab } from './AdminProductsTab';

const t = createCatalogTranslator('AdminCatalog');

const runCsvImport = async (payload: { csvContent: string; dryRun: boolean }) => {
  const res = await catalogApi.importProductsCsv(payload);
  return res;
};

/**
 * Hiển thị màn hình Quản lý sản phẩm & Quà (/admin/products) chuẩn Figma 17:1004.
 *
 * @param props - Modal khởi đầu tùy chọn (vd: `import` khi truy cập link cũ `?tab=import`).
 * @returns Màn hình quản trị sản phẩm kết nối trực tiếp SVC-2.
 */
export const AdminCatalogWorkspace = (props: { initialModal?: 'import' | 'sync' }) => {
  const [products, setProducts] = useState<CatalogProductItem[]>([]);
  const [tags, setTags] = useState<CatalogTagSummary[]>([]);
  const [meanings, setMeanings] = useState<CatalogMeaningSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [reloadTick, setReloadTick] = useState(0);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [noticeText, setNoticeText] = useState<string | null>(null);
  const [createTrigger, setCreateTrigger] = useState(0);
  const [activeModal, setActiveModal] = useState<'import' | 'sync' | null>(
    props.initialModal ?? null,
  );

  useEffect(() => {
    let active = true;
    const fetchCatalog = async () => {
      try {
        const [prodList, tagList, meaningList] = await Promise.all([
          catalogApi.listAdminProducts({ limit: 200 }),
          catalogApi.listAdminTags(),
          catalogApi.listAdminMeanings(),
        ]);
        if (!active) {
          return;
        }
        setProducts(prodList);
        setTags(tagList);
        setMeanings(meaningList);
        setWorkspaceError(null);
      } catch (error) {
        if (!active) {
          return;
        }
        const resolved = resolveCatalogErrorMessage(error, t('workspace_load_error'));
        setWorkspaceError(
          resolved.code ? `[${resolved.code}] ${resolved.message}` : resolved.message,
        );
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };
    void fetchCatalog();
    return () => {
      active = false;
    };
  }, [reloadTick]);

  useEffect(() => {
    const timer = noticeText
      ? setTimeout(() => {
          setNoticeText(null);
        }, 3500)
      : undefined;
    return () => {
      if (timer !== undefined) {
        clearTimeout(timer);
      }
    };
  }, [noticeText]);

  const handleRefresh = () => {
    setReloadTick((prev) => prev + 1);
  };

  const handleImportedRefresh = async () => {
    setReloadTick((prev) => prev + 1);
    await Promise.all([]);
  };

  const handleCreateProduct = async (payload: CreateProductPayload) => {
    const created = await catalogApi.createProduct(payload);
    setProducts((prev) => [created, ...prev]);
    setNoticeText(t('notice_product_created', { sku: created.sku }));
  };

  const handleUpdateProduct = async (id: number, payload: UpdateProductPayload) => {
    const updated = await catalogApi.updateProduct(id, payload);
    setProducts((prev) => prev.map((item) => (item.id === id ? updated : item)));
    setNoticeText(t('notice_product_updated', { sku: updated.sku }));
  };

  const handleChangeStatus = async (id: number, status: ProductStatus) => {
    try {
      const updated = await catalogApi.updateProductStatus(id, status);
      setProducts((prev) => prev.map((item) => (item.id === id ? updated : item)));
      setNoticeText(t('notice_status_updated', { sku: updated.sku, status }));
    } catch (error) {
      const resolved = resolveCatalogErrorMessage(error, t('workspace_action_error'));
      setWorkspaceError(resolved.message);
    }
  };

  const handleDeleteProduct = async (id: number) => {
    try {
      const deleted = await catalogApi.deleteProduct(id);
      setProducts((prev) => prev.filter((item) => item.id !== id));
      setNoticeText(t('notice_product_deleted', { sku: deleted.sku }));
    } catch (error) {
      const resolved = resolveCatalogErrorMessage(error, t('workspace_action_error'));
      setWorkspaceError(resolved.message);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-[1168px] flex-col gap-5 pb-12">
      {/* Header 1 hàng chuẩn Figma 17:1080 */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-extrabold tracking-tight text-gm-ink sm:text-[28px] sm:leading-9">
          Quản lý sản phẩm &amp; Quà
        </h1>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setActiveModal('import');
            }}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-gm-outline bg-white px-4 text-xs font-bold text-gm-ink transition-colors hover:border-gm-primary hover:bg-gm-canvas"
          >
            <span>Import CSV</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setActiveModal('sync');
            }}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-gm-outline bg-white px-4 text-xs font-bold text-gm-ink transition-colors hover:border-gm-primary hover:bg-gm-canvas"
          >
            <RefreshIcon size={13} />
            <span>Đồng bộ Affiliate</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setCreateTrigger((prev) => prev + 1);
            }}
            className="inline-flex h-11 cursor-pointer items-center gap-1.5 rounded-full bg-gm-primary px-5 text-sm font-bold text-white transition-colors hover:bg-gm-primary-hover"
          >
            <PlusIcon size={15} />
            <span>Thêm sản phẩm</span>
          </button>
        </div>
      </header>

      {workspaceError && <InlineAlert variant="error" message={workspaceError} />}
      {noticeText && <InlineAlert variant="success" message={noticeText} />}

      <AdminProductsTab
        products={products}
        tags={tags}
        meanings={meanings}
        isLoading={isLoading}
        createTrigger={createTrigger}
        onCreateProduct={handleCreateProduct}
        onUpdateProduct={handleUpdateProduct}
        onChangeStatus={handleChangeStatus}
        onDeleteProduct={handleDeleteProduct}
      />

      {/* Modal Import CSV 2 bước */}
      <Modal
        isOpen={activeModal === 'import'}
        onClose={() => {
          setActiveModal(null);
        }}
        title="Import sản phẩm hàng loạt từ CSV"
        size="xl"
      >
        <AdminCsvImportTab onImportCsv={runCsvImport} onImportedRefresh={handleImportedRefresh} />
      </Modal>

      {/* Modal Đồng bộ Affiliate API */}
      <Modal
        isOpen={activeModal === 'sync'}
        onClose={() => {
          setActiveModal(null);
        }}
        title="Đồng bộ dữ liệu Affiliate"
        size="lg"
      >
        <AdminAffiliateApiSyncCard
          onSynced={() => {
            handleRefresh();
          }}
        />
      </Modal>
    </div>
  );
};
