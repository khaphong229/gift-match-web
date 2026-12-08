/**
 * Màn hình Admin 03c / Quản lý Feed Trang chủ Discovery (/admin/discovery — Figma 115:2369).
 *
 * Gồm 3 KPI StatCard, bảng 5 cột thứ tự bộ sưu tập (↑/↓/Sửa/Xóa), phân trang và Modal tạo/sửa bộ sưu tập.
 */

'use client';

import { useEffect, useState } from 'react';
import { PlusIcon, TrashIcon } from '@/components/icons';
import { InlineAlert, Modal, StatCard } from '@/components/ui';
import { DiscoveryCollectionFormSchema } from '@/validations/CatalogValidation';
import { catalogApi } from '../../services/catalogApi';
import type {
  AffiliateStatsResponse,
  CatalogMeaningSummary,
  DiscoveryCollectionSummary,
} from '../../types';
import { resolveCatalogErrorMessage } from '../../utils/catalogHelpers';
import { createCatalogTranslator } from '../../utils/catalogText';

const t = createCatalogTranslator('AdminCatalog');

const PAGE_SIZE = 10;

const deriveFrontendRoute = (collection: DiscoveryCollectionSummary): string => {
  if (collection.meaningSlug) {
    return `/kho-qua?meaning=${collection.meaningSlug}`;
  }
  if (collection.maxPriceFilter && collection.maxPriceFilter > 0) {
    return `/kho-qua?maxPrice=${collection.maxPriceFilter}`;
  }
  const normalizedType = collection.sectionType.toUpperCase();
  if (normalizedType.includes('TRENDING')) {
    return '/kho-qua?sort=popular';
  }
  if (normalizedType.includes('DEAL')) {
    return '/kho-qua?sort=price_asc';
  }
  return '/kho-qua';
};

/**
 * Hiển thị màn hình Quản lý Feed Trang chủ (Discovery) chuẩn Figma 115:2369.
 *
 * @returns Màn hình Admin 03c gồm 3 KPI, bảng thứ tự bộ sưu tập và modal CRUD.
 */
export const AdminDiscoveryFeedTab = () => {
  const [collections, setCollections] = useState<DiscoveryCollectionSummary[]>([]);
  const [meanings, setMeanings] = useState<CatalogMeaningSummary[]>([]);
  const [affiliateStats, setAffiliateStats] = useState<AffiliateStatsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeText, setNoticeText] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCollection, setEditingCollection] = useState<DiscoveryCollectionSummary | null>(
    null,
  );
  const [sectionType, setSectionType] = useState('UNDER_300K');
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [meaningIdText, setMeaningIdText] = useState('');
  const [maxPriceText, setMaxPriceText] = useState('');

  useEffect(() => {
    let active = true;
    const loadFeed = async () => {
      try {
        const [collectionList, meaningList, stats] = await Promise.all([
          catalogApi.listAdminCollections(),
          catalogApi.listAdminMeanings(),
          catalogApi.getAffiliateStats(),
        ]);
        if (!active) {
          return;
        }
        setCollections(collectionList);
        setMeanings(meaningList);
        setAffiliateStats(stats);
        setErrorMsg(null);
      } catch (error) {
        if (!active) {
          return;
        }
        setErrorMsg(resolveCatalogErrorMessage(error, t('workspace_load_error')).message);
      } finally {
        if (active) {
          setIsLoading(false);
        }
      }
    };
    void loadFeed();
    return () => {
      active = false;
    };
  }, []);

  const sortedCollections = [...collections].toSorted((a, b) => a.sortOrder - b.sortOrder);
  const activeCollectionsCount = sortedCollections.filter((col) => col.isActive).length;
  const totalFeedProductsCount = sortedCollections.reduce((sum, col) => sum + col.items.length, 0);
  const discoverySourceClicks = (affiliateStats?.bySourceScreen ?? [])
    .filter((entry) =>
      ['DISCOVERY', 'HOME', 'DISCOVERY_HOME'].includes(entry.sourceScreen.toUpperCase()),
    )
    .reduce((sum, entry) => sum + entry.totalClicks, 0);
  const feedClicksDisplay =
    discoverySourceClicks > 0 ? discoverySourceClicks : (affiliateStats?.clicksLast7Days ?? 0);

  const totalPages = Math.max(1, Math.ceil(sortedCollections.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const startIdx = (safePage - 1) * PAGE_SIZE;
  const pageItems = sortedCollections.slice(startIdx, startIdx + PAGE_SIZE);
  const startLabel = sortedCollections.length === 0 ? 0 : startIdx + 1;
  const endLabel = Math.min(sortedCollections.length, startIdx + PAGE_SIZE);

  const openCreateModal = () => {
    setEditingCollection(null);
    setSectionType('UNDER_300K');
    setTitle('');
    setSubtitle('');
    setMeaningIdText('');
    setMaxPriceText('');
    setErrorMsg(null);
    setIsModalOpen(true);
  };

  const openEditModal = (col: DiscoveryCollectionSummary) => {
    setEditingCollection(col);
    setSectionType(col.sectionType);
    setTitle(col.title);
    setSubtitle(col.subtitle ?? '');
    setMeaningIdText(col.meaningId ? String(col.meaningId) : '');
    setMaxPriceText(col.maxPriceFilter ? String(col.maxPriceFilter) : '');
    setErrorMsg(null);
    setIsModalOpen(true);
  };

  const handleSaveModal = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    const nextOrder = editingCollection?.sortOrder ?? sortedCollections.length + 1;
    const parsed = DiscoveryCollectionFormSchema.safeParse({
      sectionType,
      title,
      subtitle: subtitle.trim() || undefined,
      sortOrder: nextOrder,
      isActive: editingCollection?.isActive ?? true,
    });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? t('feed_validation_error'));
      return;
    }

    setBusy(true);
    try {
      const meaningId = Number(meaningIdText) > 0 ? Number(meaningIdText) : undefined;
      const maxPriceFilter = Number(maxPriceText) > 0 ? Number(maxPriceText) : undefined;

      if (editingCollection) {
        const updated = await catalogApi.updateCollection(editingCollection.id, {
          ...parsed.data,
          meaningId: meaningId ?? null,
          maxPriceFilter: maxPriceFilter ?? null,
        });
        setCollections((prev) =>
          prev.map((item) => (item.id === editingCollection.id ? updated : item)),
        );
      } else {
        const created = await catalogApi.createCollection({
          ...parsed.data,
          meaningId,
          maxPriceFilter,
        });
        setCollections((prev) => [...prev, created]);
      }
      setIsModalOpen(false);
      setNoticeText(t('notice_feed_saved'));
    } catch (error) {
      setErrorMsg(resolveCatalogErrorMessage(error, t('feed_save_error')).message);
    } finally {
      setBusy(false);
    }
  };

  const handleMove = async (globalIndex: number, direction: -1 | 1) => {
    const targetIdx = globalIndex + direction;
    const current = sortedCollections[globalIndex];
    const swapTarget = sortedCollections[targetIdx];
    if (!current || !swapTarget) {
      return;
    }
    setBusy(true);
    try {
      const [updatedCurrent, updatedSwap] = await Promise.all([
        catalogApi.updateCollection(current.id, { sortOrder: swapTarget.sortOrder }),
        catalogApi.updateCollection(swapTarget.id, { sortOrder: current.sortOrder }),
      ]);
      setCollections((prev) =>
        prev.map((item) => {
          if (item.id === updatedCurrent.id) {
            return updatedCurrent;
          }
          if (item.id === updatedSwap.id) {
            return updatedSwap;
          }
          return item;
        }),
      );
    } catch (error) {
      setErrorMsg(resolveCatalogErrorMessage(error, t('feed_save_error')).message);
    } finally {
      setBusy(false);
    }
  };

  const handleToggleActive = async (col: DiscoveryCollectionSummary) => {
    setBusy(true);
    try {
      const updated = await catalogApi.updateCollection(col.id, { isActive: !col.isActive });
      setCollections((prev) => prev.map((item) => (item.id === col.id ? updated : item)));
    } catch (error) {
      setErrorMsg(resolveCatalogErrorMessage(error, t('feed_save_error')).message);
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (id: number) => {
    setBusy(true);
    try {
      await catalogApi.deleteCollection(id);
      setCollections((prev) => prev.filter((item) => item.id !== id));
    } catch (error) {
      setErrorMsg(resolveCatalogErrorMessage(error, t('feed_save_error')).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-[1168px] flex-col gap-5 pb-12">
      {/* Header chuẩn Figma 115:2457 */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight text-gm-ink">
          Quản lý Feed Trang chủ (Discovery)
        </h1>

        <button
          type="button"
          onClick={openCreateModal}
          className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-gm-primary px-4 text-xs font-bold text-white transition-colors hover:bg-gm-primary-hover"
        >
          <PlusIcon size={14} />
          <span>Tạo bộ sưu tập</span>
        </button>
      </header>

      {errorMsg && <InlineAlert variant="error" message={errorMsg} />}
      {noticeText && <InlineAlert variant="success" message={noticeText} />}

      {/* Hàng 3 KPI StatCard chuẩn Figma 115:2462 */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard
          label="Bộ sưu tập đang hiển thị"
          value={isLoading ? '...' : String(activeCollectionsCount)}
          delta="Trang chủ · M07"
          deltaTone="success"
        />
        <StatCard
          label="Tổng sản phẩm trên Feed"
          value={isLoading ? '...' : String(totalFeedProductsCount)}
          delta="Đã duyệt ACTIVE"
          deltaTone="success"
        />
        <StatCard
          label="Lượt điều hướng từ Feed"
          value={isLoading ? '...' : feedClicksDisplay.toLocaleString('vi-VN')}
          delta="Từ nguồn Discovery / Trang chủ"
          deltaTone="success"
        />
      </div>

      {/* Bảng 5 cột chuẩn Figma 115:2475 */}
      <section className="overflow-hidden rounded-[20px] border border-gm-outline bg-white">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gm-outline px-6 py-4">
          <h2 className="text-base font-bold text-gm-ink">
            Thứ tự hiển thị bộ sưu tập trên Trang chủ
          </h2>
          <span className="text-xs text-gm-ink-secondary">
            Bấm ↑ / ↓ để sắp xếp thứ tự hiển thị feed
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-gm-outline bg-gm-surface-muted text-xs font-semibold text-gm-ink-secondary">
                <th className="w-20 px-6 py-3">Thứ tự</th>
                <th className="px-4 py-3">Tên bộ sưu tập</th>
                <th className="px-4 py-3">Điều hướng FE</th>
                <th className="px-4 py-3">Trạng thái</th>
                <th className="px-6 py-3 text-right">Sắp xếp &amp; Sửa</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gm-outline">
              {isLoading && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-6 py-10 text-center text-xs font-semibold text-gm-ink-muted"
                  >
                    {t('loading_label')}
                  </td>
                </tr>
              )}

              {!isLoading && pageItems.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-6 py-10 text-center text-xs font-semibold text-gm-ink-muted"
                  >
                    Chưa có bộ sưu tập nào. Nhấn &ldquo;+ Tạo bộ sưu tập&rdquo; để khởi tạo.
                  </td>
                </tr>
              )}

              {!isLoading &&
                pageItems.map((collection, idx) => {
                  const globalIdx = startIdx + idx;
                  return (
                    <tr key={collection.id} className="transition-colors hover:bg-gm-canvas/60">
                      <td className="px-6 py-4 text-[13px] font-bold text-gm-primary-ink">
                        #{collection.sortOrder}
                      </td>
                      <td className="px-4 py-4">
                        <p className="text-sm font-bold text-gm-ink">{collection.title}</p>
                        <p className="text-xs text-gm-ink-muted">
                          {collection.items.length} sản phẩm ·{' '}
                          {collection.subtitle ?? collection.sectionType}
                        </p>
                      </td>
                      <td className="px-4 py-4 font-mono text-xs text-gm-ink-secondary">
                        {deriveFrontendRoute(collection)}
                      </td>
                      <td className="px-4 py-4">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => {
                            void handleToggleActive(collection);
                          }}
                          className={`cursor-pointer rounded-full px-3 py-1 text-xs font-bold ${
                            collection.isActive
                              ? 'bg-gm-success-soft text-gm-success'
                              : 'bg-gm-surface-muted text-gm-ink-muted'
                          }`}
                        >
                          {collection.isActive ? 'Đang hiển thị' : 'Tạm ẩn'}
                        </button>
                      </td>
                      <td className="px-6 py-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={busy || globalIdx === 0}
                            onClick={() => {
                              void handleMove(globalIdx, -1);
                            }}
                            aria-label={`Đưa ${collection.title} lên trên`}
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-gm-outline bg-gm-canvas text-xs font-bold text-gm-ink hover:border-gm-primary disabled:opacity-40"
                          >
                            ↑
                          </button>
                          <button
                            type="button"
                            disabled={busy || globalIdx === sortedCollections.length - 1}
                            onClick={() => {
                              void handleMove(globalIdx, 1);
                            }}
                            aria-label={`Đưa ${collection.title} xuống dưới`}
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-gm-outline bg-gm-canvas text-xs font-bold text-gm-ink hover:border-gm-primary disabled:opacity-40"
                          >
                            ↓
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              openEditModal(collection);
                            }}
                            className="h-8 cursor-pointer rounded-lg border border-gm-outline bg-white px-3 text-xs font-bold text-gm-ink hover:border-gm-primary hover:text-gm-primary-ink"
                          >
                            Sửa
                          </button>
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => {
                              void handleDelete(collection.id);
                            }}
                            aria-label={`${t('delete_action')} ${collection.title}`}
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-gm-outline bg-white text-gm-error hover:border-gm-error hover:bg-gm-error-soft"
                          >
                            <TrashIcon size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Thanh phân trang chuẩn Figma 115:2565 */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[16px] border border-gm-outline bg-white px-5 py-3">
        <span className="text-xs font-semibold text-gm-ink-muted">
          Hiển thị {startLabel}–{endLabel} trong {sortedCollections.length} mục
        </span>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            disabled={safePage <= 1}
            onClick={() => {
              setCurrentPage(Math.max(1, safePage - 1));
            }}
            aria-label="Trang trước"
            className="inline-flex h-[30px] min-w-[30px] cursor-pointer items-center justify-center rounded-[12px] border border-gm-outline bg-gm-canvas px-2 text-xs font-bold text-gm-ink disabled:opacity-40"
          >
            ‹
          </button>
          <span className="inline-flex h-[30px] min-w-[30px] items-center justify-center rounded-[12px] border border-gm-primary bg-gm-primary px-2 text-xs font-bold text-white">
            {safePage}
          </span>
          <button
            type="button"
            disabled={safePage >= totalPages}
            onClick={() => {
              setCurrentPage(Math.min(totalPages, safePage + 1));
            }}
            aria-label="Trang sau"
            className="inline-flex h-[30px] min-w-[30px] cursor-pointer items-center justify-center rounded-[12px] border border-gm-outline bg-gm-canvas px-2 text-xs font-bold text-gm-ink disabled:opacity-40"
          >
            ›
          </button>
        </div>
      </div>

      {/* Modal Tạo / Sửa bộ sưu tập */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
        }}
        title={editingCollection ? 'Chỉnh sửa bộ sưu tập Feed' : 'Tạo bộ sưu tập Feed Trang chủ'}
        size="md"
      >
        <form
          onSubmit={(e) => {
            void handleSaveModal(e);
          }}
          className="flex flex-col gap-4"
        >
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div className="flex flex-col gap-1.5">
              <label htmlFor="col-section-type" className="text-xs font-bold text-gm-ink-secondary">
                Mã loại section *
              </label>
              <input
                id="col-section-type"
                type="text"
                value={sectionType}
                onChange={(e) => {
                  setSectionType(e.target.value);
                }}
                placeholder="UNDER_300K"
                className="h-10 rounded-xl border border-gm-outline bg-gm-canvas px-3 font-mono text-xs font-bold text-gm-ink outline-none focus:border-gm-primary focus:bg-white"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label htmlFor="col-max-price" className="text-xs font-bold text-gm-ink-secondary">
                Trần giá (VND)
              </label>
              <input
                id="col-max-price"
                type="number"
                min={0}
                value={maxPriceText}
                onChange={(e) => {
                  setMaxPriceText(e.target.value);
                }}
                placeholder={t('feed_max_price_placeholder')}
                className="h-10 rounded-xl border border-gm-outline bg-gm-canvas px-3 text-sm font-medium text-gm-ink outline-none focus:border-gm-primary focus:bg-white"
              />
            </div>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="col-title" className="text-xs font-bold text-gm-ink-secondary">
              Tiêu đề bộ sưu tập *
            </label>
            <input
              id="col-title"
              type="text"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
              }}
              placeholder={t('feed_title_placeholder')}
              className="h-10 rounded-xl border border-gm-outline bg-gm-canvas px-3 text-sm font-medium text-gm-ink outline-none focus:border-gm-primary focus:bg-white"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="col-meaning" className="text-xs font-bold text-gm-ink-secondary">
              Gắn nhóm ý nghĩa (tùy chọn)
            </label>
            <select
              id="col-meaning"
              value={meaningIdText}
              onChange={(e) => {
                setMeaningIdText(e.target.value);
              }}
              className="h-10 rounded-xl border border-gm-outline bg-gm-canvas px-3 text-sm font-semibold text-gm-ink outline-none focus:border-gm-primary focus:bg-white"
            >
              <option value="">{t('feed_meaning_optional')}</option>
              {meanings.map((m) => (
                <option key={m.id} value={String(m.id)}>
                  {m.name}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="col-subtitle" className="text-xs font-bold text-gm-ink-secondary">
              Mô tả ngắn
            </label>
            <input
              id="col-subtitle"
              type="text"
              value={subtitle}
              onChange={(e) => {
                setSubtitle(e.target.value);
              }}
              placeholder={t('feed_subtitle_placeholder')}
              className="h-10 rounded-xl border border-gm-outline bg-gm-canvas px-3 text-sm font-medium text-gm-ink outline-none focus:border-gm-primary focus:bg-white"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setIsModalOpen(false);
              }}
              className="h-10 cursor-pointer rounded-full border border-gm-outline bg-white px-5 text-xs font-bold text-gm-ink hover:bg-gm-canvas"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={busy}
              className="h-10 cursor-pointer rounded-full bg-gm-primary px-6 text-xs font-bold text-white hover:bg-gm-primary-hover disabled:opacity-50"
            >
              {busy && t('saving_button')}
              {!busy && (editingCollection ? 'Lưu thay đổi' : 'Tạo bộ sưu tập')}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
