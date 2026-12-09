/**
 * Thẻ kết nối & đồng bộ dữ liệu sản phẩm Affiliate qua API (M03 · FN-M03-04).
 */

'use client';

import { useState } from 'react';
import { RefreshIcon } from '@/components/icons';
import { InlineAlert } from '@/components/ui';
import { catalogApi } from '../../services/catalogApi';
import type { AffiliateSyncResponse, MerchantSource } from '../../types';
import { resolveCatalogErrorMessage } from '../../utils/catalogHelpers';
import { createCatalogTranslator } from '../../utils/catalogText';

const t = createCatalogTranslator('AdminCatalog');

const parseAffiliateMerchant = (value: string): MerchantSource => {
  if (value === 'TIKTOK' || value === 'LAZADA' || value === 'TIKI') {
    return value;
  }
  return 'SHOPEE';
};

/**
 * Cho phép Admin chạy kiểm thử xem trước (dryRun) hoặc đồng bộ thật dữ liệu sản phẩm
 * từ Affiliate API của Shopee, Tiki, TikTok Shop hoặc Lazada vào catalog_db.
 *
 * @param props - Callback làm mới dữ liệu workspace sau khi đồng bộ thật.
 * @returns Khối giao diện kết nối nguồn Affiliate API.
 */
export const AdminAffiliateApiSyncCard = (props: { onSynced?: () => void }) => {
  const [merchantSource, setMerchantSource] = useState<MerchantSource>('SHOPEE');
  const [feedUrl, setFeedUrl] = useState('');
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncResult, setSyncResult] = useState<AffiliateSyncResponse | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);

  const runSync = async (dryRun: boolean) => {
    setIsSyncing(true);
    setSyncError(null);
    try {
      const result = await catalogApi.syncAffiliateFeed({
        merchantSource,
        feedUrl: feedUrl.trim() || undefined,
        dryRun,
      });
      setSyncResult(result);
      if (!dryRun) {
        props.onSynced?.();
      }
    } catch (error) {
      const resolved = resolveCatalogErrorMessage(error, t('affiliate_sync_error'));
      setSyncError(resolved.code ? `[${resolved.code}] ${resolved.message}` : resolved.message);
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <section className="flex flex-col gap-4 rounded-[24px] border border-[#ECE6DA] bg-white p-4 shadow-xs sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="inline-block rounded-full bg-[#FDE8E1] px-2.5 py-0.5 text-[11px] font-extrabold text-[#D95D4C] uppercase">
            M03 · AFFILIATE API
          </span>
          <h3 className="mt-1 text-base font-black text-[#23272D]">{t('affiliate_sync_title')}</h3>
          <p className="mt-0.5 text-xs font-medium text-[#7D828A]">{t('affiliate_sync_desc')}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
        <div className="md:col-span-3">
          <label
            htmlFor="affiliate-merchant-select"
            className="mb-1 block text-xs font-bold text-[#4B5058]"
          >
            {t('affiliate_sync_provider_label')}
          </label>
          <select
            id="affiliate-merchant-select"
            value={merchantSource}
            onChange={(event) => {
              setMerchantSource(parseAffiliateMerchant(event.target.value));
            }}
            className="w-full rounded-xl border border-[#ECE6DA] bg-[#FCF9F2] px-3 py-2 text-base font-bold text-[#23272D] outline-none focus:border-[#EF6B5B] sm:text-sm"
          >
            <option value="SHOPEE">Shopee Mall API</option>
            <option value="TIKI">Tiki Trading API</option>
            <option value="TIKTOK">TikTok Shop API</option>
            <option value="LAZADA">Lazada Partner API</option>
          </select>
        </div>

        <div className="md:col-span-5">
          <label
            htmlFor="affiliate-feed-url-input"
            className="mb-1 block text-xs font-bold text-[#4B5058]"
          >
            {t('affiliate_sync_url_label')}
          </label>
          <input
            id="affiliate-feed-url-input"
            type="url"
            value={feedUrl}
            onChange={(event) => {
              setFeedUrl(event.target.value);
            }}
            placeholder={t('affiliate_sync_url_placeholder')}
            className="w-full rounded-xl border border-[#ECE6DA] bg-[#FCF9F2] px-3 py-2 text-base font-medium text-[#23272D] outline-none focus:border-[#EF6B5B] sm:text-sm"
          />
        </div>

        <div className="flex items-end gap-2 md:col-span-4">
          <button
            type="button"
            disabled={isSyncing}
            onClick={() => {
              void runSync(true);
            }}
            className="min-h-10 flex-1 cursor-pointer rounded-xl border border-[#ECE6DA] bg-[#FCF9F2] px-3 py-2 text-xs font-extrabold text-[#23272D] transition-colors hover:border-[#EF6B5B] disabled:opacity-50"
          >
            {t('affiliate_sync_dry_run_btn')}
          </button>
          <button
            type="button"
            disabled={isSyncing}
            onClick={() => {
              void runSync(false);
            }}
            className="inline-flex min-h-10 flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-[#EF6B5B] px-3 py-2 text-xs font-extrabold text-white transition-colors hover:bg-[#D95D4C] disabled:opacity-50"
          >
            <RefreshIcon size={14} className={isSyncing ? 'animate-spin' : ''} />
            {t('affiliate_sync_commit_btn')}
          </button>
        </div>
      </div>

      {syncError ? <InlineAlert variant="error" message={syncError} /> : null}

      {syncResult ? (
        <InlineAlert
          variant="success"
          message={
            syncResult.dryRun
              ? t('affiliate_sync_preview_result', {
                  merchant: syncResult.merchantSource,
                  created: syncResult.createdCount,
                  updated: syncResult.updatedCount,
                })
              : t('affiliate_sync_commit_result', {
                  merchant: syncResult.merchantSource,
                  created: syncResult.createdCount,
                  updated: syncResult.updatedCount,
                })
          }
        />
      ) : null}
    </section>
  );
};
