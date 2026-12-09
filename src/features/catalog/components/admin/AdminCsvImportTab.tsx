/**
 * Tab 2 Admin Portal: Import CSV sản phẩm 2 bước (dryRun xem trước -> Commit Transaction — M03).
 */

'use client';

import { useState } from 'react';
import { CheckIcon, SparkleIcon } from '@/components/icons';
import { InlineAlert } from '@/components/ui';
import { formatCurrencyVnd } from '@/utils/GiftMatchConfig';
import type { CsvImportResponse } from '../../types';
import { buildSampleImportCsv, resolveCatalogErrorMessage } from '../../utils/catalogHelpers';
import { createCatalogTranslator } from '../../utils/catalogText';

const t = createCatalogTranslator('AdminCatalog');

/**
 * Hiển thị công cụ nạp CSV hàng loạt có kiểm tra lỗi từng dòng trước khi lưu vào catalog_db.
 *
 * @param props - Hàm gọi API import CSV và callback đồng bộ lại danh sách kho.
 * @returns Giao diện Tab 2 Import CSV.
 */
export const AdminCsvImportTab = (props: {
  onImportCsv: (payload: { csvContent: string; dryRun: boolean }) => Promise<CsvImportResponse>;
  onImportedRefresh: () => Promise<void>;
}) => {
  const [csvContent, setCsvContent] = useState('');
  const [previewResult, setPreviewResult] = useState<CsvImportResponse | null>(null);
  const [commitResult, setCommitResult] = useState<CsvImportResponse | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleLoadSample = () => {
    const suffix = String(Date.now()).slice(-4);
    setCsvContent(buildSampleImportCsv(suffix));
    setPreviewResult(null);
    setCommitResult(null);
    setErrorText(null);
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      return;
    }
    const text = await file.text();
    setCsvContent(text);
    setPreviewResult(null);
    setCommitResult(null);
    setErrorText(null);
  };

  const handleRunDryRun = async () => {
    if (!csvContent.trim()) {
      setErrorText(t('csv_empty_error'));
      return;
    }
    setBusy(true);
    setErrorText(null);
    setCommitResult(null);
    try {
      const res = await props.onImportCsv({ csvContent, dryRun: true });
      setPreviewResult(res);
    } catch (error) {
      setPreviewResult(null);
      const resolved = resolveCatalogErrorMessage(error, t('csv_preview_error'));
      setErrorText(resolved.code ? `[${resolved.code}] ${resolved.message}` : resolved.message);
    } finally {
      setBusy(false);
    }
  };

  const handleCommitImport = async () => {
    if (!csvContent.trim()) {
      setErrorText(t('csv_empty_error'));
      return;
    }
    setBusy(true);
    setErrorText(null);
    try {
      const res = await props.onImportCsv({ csvContent, dryRun: false });
      setCommitResult(res);
      setPreviewResult(null);
      await props.onImportedRefresh();
    } catch (error) {
      const resolved = resolveCatalogErrorMessage(error, t('csv_commit_error'));
      setErrorText(resolved.code ? `[${resolved.code}] ${resolved.message}` : resolved.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-4 rounded-[24px] border border-[#ECE6DA] bg-white p-4 shadow-xs sm:p-6">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-lg font-black text-[#23272D]">{t('csv_title')}</h2>
            <p className="mt-0.5 text-xs font-medium text-[#7D828A]">{t('csv_subtitle')}</p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <label className="cursor-pointer rounded-full border border-[#ECE6DA] bg-[#FCF9F2] px-4 py-2 text-xs font-bold text-[#23272D] hover:border-[#EF6B5B]">
              <span>{t('csv_upload_button')}</span>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={(e) => {
                  void handleFileChange(e);
                }}
                className="hidden"
              />
            </label>
            <button
              type="button"
              onClick={handleLoadSample}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#FDE8E1] px-4 py-2 text-xs font-extrabold text-[#D95D4C] hover:bg-[#EF6B5B] hover:text-white"
            >
              <SparkleIcon size={13} />
              <span>{t('csv_load_sample')}</span>
            </button>
          </div>
        </div>

        <textarea
          rows={8}
          value={csvContent}
          onChange={(e) => {
            setCsvContent(e.target.value);
            setPreviewResult(null);
          }}
          placeholder={t('csv_textarea_placeholder')}
          className="w-full rounded-2xl border border-[#ECE6DA] bg-[#FCF9F2] p-4 font-mono text-base leading-relaxed text-[#23272D] outline-none focus:border-[#EF6B5B] focus:bg-white sm:text-xs"
        />

        {errorText && <InlineAlert variant="error" message={errorText} />}

        {commitResult && (
          <InlineAlert
            variant="success"
            message={t('csv_commit_success', {
              count: commitResult.importedCount ?? commitResult.items.length,
            })}
          />
        )}

        <div className="flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            disabled={busy || !csvContent.trim()}
            onClick={() => {
              void handleRunDryRun();
            }}
            className="cursor-pointer rounded-full border border-[#23272D] bg-white px-5 py-2.5 text-xs font-extrabold text-[#23272D] hover:bg-[#FCF9F2] disabled:opacity-50"
          >
            {busy ? t('loading_label') : t('csv_preview_button')}
          </button>
          <button
            type="button"
            disabled={busy || !previewResult?.valid}
            onClick={() => {
              void handleCommitImport();
            }}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-[#EF6B5B] px-6 py-2.5 text-xs font-extrabold text-white shadow-xs hover:bg-[#D95D4C] disabled:opacity-50"
          >
            <CheckIcon size={14} />
            <span>{t('csv_commit_button')}</span>
          </button>
        </div>
      </div>

      {/* Bảng kết quả Xem trước (dryRun: true) */}
      {previewResult && (
        <div className="overflow-hidden rounded-[24px] border border-[#15803D]/30 bg-white shadow-xs">
          <div className="flex items-center justify-between border-b border-[#ECE6DA] bg-[#ECFDF5] px-5 py-3">
            <span className="text-xs font-extrabold text-[#15803D]">
              {t('csv_preview_ready', {
                count: previewResult.previewCount ?? previewResult.items.length,
              })}
            </span>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#ECE6DA] bg-[#FCF9F2] font-extrabold text-[#7D828A] uppercase">
                  <th className="px-4 py-2.5">{t('col_sku')}</th>
                  <th className="px-3 py-2.5">{t('col_product')}</th>
                  <th className="px-3 py-2.5 text-right">{t('col_price')}</th>
                  <th className="px-3 py-2.5">{t('col_merchant')}</th>
                  <th className="px-4 py-2.5">{t('field_meaning_text')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#ECE6DA]">
                {previewResult.items.map((item) => (
                  <tr key={item.sku}>
                    <td className="px-4 py-2.5 font-mono font-bold text-[#23272D]">{item.sku}</td>
                    <td className="px-3 py-2.5 font-bold text-[#23272D]">{item.name}</td>
                    <td className="px-3 py-2.5 text-right font-extrabold text-[#EF6B5B]">
                      {formatCurrencyVnd(item.price)}
                    </td>
                    <td className="px-3 py-2.5 font-semibold text-[#4B5058]">
                      {item.merchantSource}
                    </td>
                    <td className="px-4 py-2.5 text-[#4B5058] italic">{item.customMeaningText}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
