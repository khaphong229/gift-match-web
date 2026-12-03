/**
 * Không gian quản trị Catalog & Discovery 5-Tab Workspace (/admin/products — M03, M07, ADM04).
 */

'use client';

import { useEffect, useState } from 'react';
import { GiftIcon, RefreshIcon } from '@/components/icons';
import { InlineAlert } from '@/components/ui';
import { catalogApi } from '../../services/catalogApi';
import type {
  AffiliateStatsResponse,
  CatalogMeaningSummary,
  CatalogProductItem,
  CatalogTagSummary,
  CreateCollectionPayload,
  CreateMeaningPayload,
  CreateProductPayload,
  CreateTagPayload,
  DiscoveryCollectionSummary,
  ProductStatus,
  UpdateCollectionPayload,
  UpdateMeaningPayload,
  UpdateProductPayload,
  UpdateTagPayload,
} from '../../types';
import { resolveCatalogErrorMessage } from '../../utils/catalogHelpers';
import { createCatalogTranslator } from '../../utils/catalogText';
import { AdminAffiliateStatsTab } from './AdminAffiliateStatsTab';
import { AdminCsvImportTab } from './AdminCsvImportTab';
import { AdminDiscoveryFeedTab } from './AdminDiscoveryFeedTab';
import { AdminProductsTab } from './AdminProductsTab';
import { AdminTaxonomyTab } from './AdminTaxonomyTab';

const t = createCatalogTranslator('AdminCatalog');

type AdminCatalogTabId = 'products' | 'import' | 'taxonomy' | 'feed' | 'affiliate';

const parseTabParam = (raw: string | null): AdminCatalogTabId => {
  if (
    raw === 'products' ||
    raw === 'import' ||
    raw === 'taxonomy' ||
    raw === 'feed' ||
    raw === 'affiliate'
  ) {
    return raw;
  }
  return 'products';
};

const runCsvImport = async (payload: { csvContent: string; dryRun: boolean }) => {
  const res = await catalogApi.importProductsCsv(payload);
  return res;
};

/**
 * Hiển thị cổng quản trị Catalog & Affiliate gồm 5 tab dính đồng bộ trực tiếp với SVC-2.
 *
 * @param props - Tab khởi đầu tùy chọn từ URL query.
 * @returns Không gian làm việc quản trị Catalog hoàn chỉnh.
 */
export const AdminCatalogWorkspace = (props: { initialTab?: string }) => {
  const urlTab = parseTabParam(props.initialTab ?? null);

  const [tabOverride, setTabOverride] = useState<{
    baseUrlTab: AdminCatalogTabId;
    tab: AdminCatalogTabId;
  } | null>(null);
  const [products, setProducts] = useState<CatalogProductItem[]>([]);
  const [tags, setTags] = useState<CatalogTagSummary[]>([]);
  const [meanings, setMeanings] = useState<CatalogMeaningSummary[]>([]);
  const [collections, setCollections] = useState<DiscoveryCollectionSummary[]>([]);
  const [affiliateStats, setAffiliateStats] = useState<AffiliateStatsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [reloadTick, setReloadTick] = useState(0);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [noticeText, setNoticeText] = useState<string | null>(null);

  const activeTab = tabOverride && tabOverride.baseUrlTab === urlTab ? tabOverride.tab : urlTab;

  const selectTab = (tab: AdminCatalogTabId) => {
    setTabOverride({ baseUrlTab: urlTab, tab });
  };

  useEffect(() => {
    let active = true;
    const fetchAll = async () => {
      try {
        const [prodList, tagList, meaningList, collectionList, stats] = await Promise.all([
          catalogApi.listAdminProducts({ limit: 100 }),
          catalogApi.listAdminTags(),
          catalogApi.listAdminMeanings(),
          catalogApi.listAdminCollections(),
          catalogApi.getAffiliateStats(),
        ]);
        if (!active) {
          return;
        }
        setProducts(prodList);
        setTags(tagList);
        setMeanings(meaningList);
        setCollections(collectionList);
        setAffiliateStats(stats);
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
          setIsRefreshing(false);
        }
      }
    };
    void fetchAll();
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
    setIsRefreshing(true);
    setReloadTick((prev) => prev + 1);
  };

  const handleImportedRefresh = async () => {
    setIsRefreshing(true);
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

  const handleCreateTag = async (payload: CreateTagPayload) => {
    const created = await catalogApi.createTag(payload);
    setTags((prev) => [...prev, created]);
    setNoticeText(t('notice_taxonomy_saved'));
  };

  const handleUpdateTag = async (id: number, payload: UpdateTagPayload) => {
    const updated = await catalogApi.updateTag(id, payload);
    setTags((prev) => prev.map((item) => (item.id === id ? updated : item)));
  };

  const handleDeleteTag = async (id: number) => {
    await catalogApi.deleteTag(id);
    setTags((prev) => prev.filter((item) => item.id !== id));
  };

  const handleCreateMeaning = async (payload: CreateMeaningPayload) => {
    const created = await catalogApi.createMeaning(payload);
    setMeanings((prev) => [...prev, created]);
    setNoticeText(t('notice_taxonomy_saved'));
  };

  const handleUpdateMeaning = async (id: number, payload: UpdateMeaningPayload) => {
    const updated = await catalogApi.updateMeaning(id, payload);
    setMeanings((prev) => prev.map((item) => (item.id === id ? updated : item)));
  };

  const handleDeleteMeaning = async (id: number) => {
    await catalogApi.deleteMeaning(id);
    setMeanings((prev) => prev.filter((item) => item.id !== id));
  };

  const handleCreateCollection = async (payload: CreateCollectionPayload) => {
    const created = await catalogApi.createCollection(payload);
    setCollections((prev) => [...prev, created]);
    setNoticeText(t('notice_feed_saved'));
  };

  const handleUpdateCollection = async (id: number, payload: UpdateCollectionPayload) => {
    const updated = await catalogApi.updateCollection(id, payload);
    setCollections((prev) => prev.map((item) => (item.id === id ? updated : item)));
  };

  const handleDeleteCollection = async (id: number) => {
    await catalogApi.deleteCollection(id);
    setCollections((prev) => prev.filter((item) => item.id !== id));
  };

  const tabs: { id: AdminCatalogTabId; label: string; count?: number }[] = [
    { id: 'products', label: t('tab_products'), count: products.length },
    { id: 'import', label: t('tab_import') },
    { id: 'taxonomy', label: t('tab_taxonomy'), count: tags.length + meanings.length },
    { id: 'feed', label: t('tab_feed'), count: collections.length },
    { id: 'affiliate', label: t('tab_affiliate') },
  ];

  return (
    <div className="mx-auto flex w-full max-w-7xl flex-col gap-6 pb-16">
      <div className="rounded-3xl border border-[#ECE6DA] bg-white p-6 shadow-xs sm:p-7">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FDE8E1] px-3 py-1 text-xs font-extrabold text-[#D95D4C]">
                <GiftIcon size={14} />
                SVC-2: Catalog &amp; Discovery (:3002)
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ECE6DA] bg-[#ECFDF5] px-2.5 py-1 text-[11px] font-bold text-[#15803D]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#15803D]" />
                catalog_db
              </span>
            </div>
            <h1 className="text-2xl font-black tracking-tight text-[#23272D] sm:text-3xl">
              {t('workspace_title')}
            </h1>
            <p className="max-w-2xl text-xs font-medium text-[#7D828A] sm:text-sm">
              {t('workspace_subtitle')}
            </p>
          </div>

          <button
            type="button"
            disabled={isRefreshing}
            onClick={handleRefresh}
            className="inline-flex cursor-pointer items-center gap-2 self-start rounded-full border border-[#ECE6DA] bg-white px-5 py-2.5 text-xs font-extrabold text-[#23272D] shadow-xs hover:border-[#EF6B5B] hover:bg-[#FCF9F2] disabled:opacity-50"
          >
            <RefreshIcon size={14} className={isRefreshing ? 'animate-spin text-[#EF6B5B]' : ''} />
            <span>{isRefreshing ? t('refreshing_label') : t('refresh_button')}</span>
          </button>
        </div>
      </div>

      <nav
        aria-label={t('subnav_aria')}
        className="sticky top-[80px] z-20 flex flex-wrap items-center gap-1.5 rounded-2xl border border-[#ECE6DA] bg-white/95 p-2 shadow-xs backdrop-blur-md"
      >
        {tabs.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                selectTab(tab.id);
              }}
              className={`inline-flex cursor-pointer items-center gap-2 rounded-xl px-4 py-2 text-xs font-extrabold transition-colors sm:text-sm ${
                active
                  ? 'bg-[#EF6B5B] text-white shadow-xs'
                  : 'text-[#4B5058] hover:bg-[#FCF9F2] hover:text-[#23272D]'
              }`}
            >
              <span>{tab.label}</span>
              {typeof tab.count === 'number' && (
                <span
                  className={`rounded-full px-2 py-0.5 text-[10px] font-black ${
                    active ? 'bg-white/25 text-white' : 'bg-[#F3EFE6] text-[#7D828A]'
                  }`}
                >
                  {tab.count}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {workspaceError && <InlineAlert variant="error" message={workspaceError} />}
      {noticeText && <InlineAlert variant="success" message={noticeText} />}

      {activeTab === 'products' && (
        <AdminProductsTab
          products={products}
          tags={tags}
          meanings={meanings}
          isLoading={isLoading}
          onCreateProduct={handleCreateProduct}
          onUpdateProduct={handleUpdateProduct}
          onChangeStatus={handleChangeStatus}
          onDeleteProduct={handleDeleteProduct}
          onOpenCsvTab={() => {
            selectTab('import');
          }}
        />
      )}

      {activeTab === 'import' && (
        <AdminCsvImportTab onImportCsv={runCsvImport} onImportedRefresh={handleImportedRefresh} />
      )}

      {activeTab === 'taxonomy' && (
        <AdminTaxonomyTab
          tags={tags}
          meanings={meanings}
          onCreateTag={handleCreateTag}
          onUpdateTag={handleUpdateTag}
          onDeleteTag={handleDeleteTag}
          onCreateMeaning={handleCreateMeaning}
          onUpdateMeaning={handleUpdateMeaning}
          onDeleteMeaning={handleDeleteMeaning}
        />
      )}

      {activeTab === 'feed' && (
        <AdminDiscoveryFeedTab
          collections={collections}
          meanings={meanings}
          onCreateCollection={handleCreateCollection}
          onUpdateCollection={handleUpdateCollection}
          onDeleteCollection={handleDeleteCollection}
        />
      )}

      {activeTab === 'affiliate' && (
        <AdminAffiliateStatsTab
          stats={affiliateStats}
          isLoading={isLoading}
          onSynced={handleRefresh}
        />
      )}
    </div>
  );
};
