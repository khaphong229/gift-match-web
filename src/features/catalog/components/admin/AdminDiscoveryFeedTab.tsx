/**
 * Tab 4 Admin Portal: Quản lý & Sắp xếp Bộ sưu tập Feed Trang chủ Discovery (M07).
 */

'use client';

import { useState } from 'react';
import { PlusIcon, TrashIcon } from '@/components/icons';
import { InlineAlert } from '@/components/ui';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';
import { DiscoveryCollectionFormSchema } from '@/validations/CatalogValidation';
import type {
  CatalogMeaningSummary,
  CreateCollectionPayload,
  DiscoveryCollectionSummary,
  UpdateCollectionPayload,
} from '../../types';
import { resolveCatalogErrorMessage } from '../../utils/catalogHelpers';
import { createCatalogTranslator } from '../../utils/catalogText';

const t = createCatalogTranslator('AdminCatalog');

/**
 * Hiển thị danh sách Discovery Collection kèm tạo mới, bật/tắt và đổi thứ tự hiển thị sortOrder.
 *
 * @param props - Danh sách Collection, danh sách Ý nghĩa và callbacks CRUD.
 * @returns Giao diện Tab 4 Feed Trang chủ.
 */
export const AdminDiscoveryFeedTab = (props: {
  collections: DiscoveryCollectionSummary[];
  meanings: CatalogMeaningSummary[];
  onCreateCollection: (payload: CreateCollectionPayload) => Promise<void>;
  onUpdateCollection: (id: number, payload: UpdateCollectionPayload) => Promise<void>;
  onDeleteCollection: (id: number) => Promise<void>;
}) => {
  const [sectionType, setSectionType] = useState('UNDER_300K');
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [meaningIdText, setMeaningIdText] = useState('');
  const [maxPriceText, setMaxPriceText] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const sortedCollections = [...props.collections].toSorted((a, b) => a.sortOrder - b.sortOrder);

  const handleCreate = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    const nextOrder = sortedCollections.length + 1;
    const parsed = DiscoveryCollectionFormSchema.safeParse({
      sectionType,
      title,
      subtitle: subtitle.trim() || undefined,
      sortOrder: nextOrder,
      isActive: true,
    });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? t('feed_validation_error'));
      return;
    }

    setBusy(true);
    try {
      const meaningId = Number(meaningIdText) > 0 ? Number(meaningIdText) : undefined;
      const maxPriceFilter = Number(maxPriceText) > 0 ? Number(maxPriceText) : undefined;
      await props.onCreateCollection({
        ...parsed.data,
        meaningId,
        maxPriceFilter,
      });
      setTitle('');
      setSubtitle('');
      setMeaningIdText('');
      setMaxPriceText('');
    } catch (error) {
      setErrorMsg(resolveCatalogErrorMessage(error, t('feed_save_error')).message);
    } finally {
      setBusy(false);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    const targetIdx = index + direction;
    const current = sortedCollections[index];
    const swapTarget = sortedCollections[targetIdx];
    if (!current || !swapTarget) {
      return;
    }
    setBusy(true);
    try {
      await Promise.all([
        props.onUpdateCollection(current.id, { sortOrder: swapTarget.sortOrder }),
        props.onUpdateCollection(swapTarget.id, { sortOrder: current.sortOrder }),
      ]);
    } catch (error) {
      setErrorMsg(resolveCatalogErrorMessage(error, t('feed_save_error')).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {errorMsg && <InlineAlert variant="error" message={errorMsg} />}

      {/* Form thêm nhanh Bộ sưu tập mới */}
      <form
        onSubmit={(e) => {
          void handleCreate(e);
        }}
        className="flex flex-col gap-4 rounded-[24px] border border-[#ECE6DA] bg-white p-5 shadow-xs"
      >
        <div>
          <h2 className="text-lg font-black text-[#23272D]">{t('feed_create_title')}</h2>
          <p className="text-xs font-medium text-[#7D828A]">{t('feed_create_subtitle')}</p>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <input
            type="text"
            value={sectionType}
            onChange={(e) => {
              setSectionType(e.target.value);
            }}
            placeholder="UNDER_300K"
            className="h-10 rounded-xl border border-[#ECE6DA] bg-[#FCF9F2] px-3 font-mono text-xs font-bold outline-none focus:border-[#EF6B5B] focus:bg-white"
          />
          <input
            type="text"
            value={title}
            onChange={(e) => {
              setTitle(e.target.value);
            }}
            placeholder={t('feed_title_placeholder')}
            className="h-10 rounded-xl border border-[#ECE6DA] bg-[#FCF9F2] px-3 text-xs font-medium outline-none focus:border-[#EF6B5B] focus:bg-white lg:col-span-2"
          />
          <select
            value={meaningIdText}
            onChange={(e) => {
              setMeaningIdText(e.target.value);
            }}
            className="h-10 rounded-xl border border-[#ECE6DA] bg-[#FCF9F2] px-3 text-xs font-semibold outline-none focus:border-[#EF6B5B]"
          >
            <option value="">{t('feed_meaning_optional')}</option>
            {props.meanings.map((m) => (
              <option key={m.id} value={String(m.id)}>
                {m.name}
              </option>
            ))}
          </select>
          <input
            type="number"
            min={0}
            value={maxPriceText}
            onChange={(e) => {
              setMaxPriceText(e.target.value);
            }}
            placeholder={t('feed_max_price_placeholder')}
            className="h-10 rounded-xl border border-[#ECE6DA] bg-[#FCF9F2] px-3 text-xs font-medium outline-none focus:border-[#EF6B5B] focus:bg-white"
          />
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            type="text"
            value={subtitle}
            onChange={(e) => {
              setSubtitle(e.target.value);
            }}
            placeholder={t('feed_subtitle_placeholder')}
            className="h-10 flex-1 rounded-xl border border-[#ECE6DA] bg-[#FCF9F2] px-3 text-xs font-medium outline-none focus:border-[#EF6B5B] focus:bg-white"
          />
          <button
            type="submit"
            disabled={busy}
            className="inline-flex h-10 cursor-pointer items-center justify-center gap-1.5 rounded-full bg-[#EF6B5B] px-5 text-xs font-extrabold text-white hover:bg-[#D95D4C]"
          >
            <PlusIcon size={14} />
            <span>{t('feed_add_button')}</span>
          </button>
        </div>
      </form>

      {/* Danh sách các Collection hiện tại */}
      <div className="flex flex-col gap-3">
        {sortedCollections.map((collection, idx) => (
          <div
            key={collection.id}
            className="flex flex-col justify-between gap-4 rounded-[22px] border border-[#ECE6DA] bg-white p-5 shadow-xs sm:flex-row sm:items-center"
          >
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-[#23272D] px-2.5 py-0.5 font-mono text-[10px] font-extrabold text-white">
                  #{collection.sortOrder}
                </span>
                <span className="rounded-full bg-[#FDE8E1] px-2.5 py-0.5 font-mono text-[10px] font-extrabold text-[#D95D4C]">
                  {collection.sectionType}
                </span>
                {collection.maxPriceFilter && (
                  <span className="rounded-full bg-[#FDF3D8] px-2.5 py-0.5 text-[10px] font-bold text-[#7A5300]">
                    &le; {formatCurrencyVnd(collection.maxPriceFilter)}
                  </span>
                )}
                {collection.meaningName && (
                  <span className="rounded-full bg-[#FCF9F2] px-2.5 py-0.5 text-[10px] font-bold text-[#4B5058]">
                    {collection.meaningName}
                  </span>
                )}
              </div>
              <h3 className="text-base font-extrabold text-[#23272D]">{collection.title}</h3>
              {collection.subtitle && (
                <p className="text-xs font-medium text-[#7D828A]">{collection.subtitle}</p>
              )}
              <p className="text-[11px] font-semibold text-[#4B5058]">
                {t('feed_items_count', { count: collection.items.length })}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={busy || idx === 0}
                onClick={() => {
                  void handleMove(idx, -1);
                }}
                className="cursor-pointer rounded-lg border border-[#ECE6DA] bg-[#FCF9F2] px-2.5 py-1.5 text-xs font-bold text-[#23272D] hover:border-[#EF6B5B] disabled:opacity-40"
              >
                &uarr;
              </button>
              <button
                type="button"
                disabled={busy || idx === sortedCollections.length - 1}
                onClick={() => {
                  void handleMove(idx, 1);
                }}
                className="cursor-pointer rounded-lg border border-[#ECE6DA] bg-[#FCF9F2] px-2.5 py-1.5 text-xs font-bold text-[#23272D] hover:border-[#EF6B5B] disabled:opacity-40"
              >
                &darr;
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  void props.onUpdateCollection(collection.id, { isActive: !collection.isActive });
                }}
                className={`cursor-pointer rounded-full px-3 py-1 text-xs font-extrabold ${
                  collection.isActive
                    ? 'bg-[#ECFDF5] text-[#15803D]'
                    : 'bg-[#F3EFE6] text-[#7D828A]'
                }`}
              >
                {collection.isActive ? 'ACTIVE' : 'PAUSED'}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  void props.onDeleteCollection(collection.id);
                }}
                aria-label={`${t('delete_action')} ${collection.title}`}
                className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-[#ECE6DA] text-[#C83E3B] hover:border-[#C83E3B] hover:bg-[#FEF2F2]"
              >
                <TrashIcon size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
