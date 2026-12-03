/**
 * Tab 3 Admin Portal: Quản lý bộ từ điển Tag phân loại & Ý nghĩa món quà (M03).
 */

'use client';

import { useState } from 'react';
import { PlusIcon, TrashIcon } from '@/components/icons';
import { InlineAlert } from '@/components/ui';
import { MeaningFormSchema, TagFormSchema } from '@/validations/CatalogValidation';
import type {
  CatalogMeaningSummary,
  CatalogTagSummary,
  CreateMeaningPayload,
  CreateTagPayload,
  UpdateMeaningPayload,
  UpdateTagPayload,
} from '../../types';
import { resolveCatalogErrorMessage } from '../../utils/catalogHelpers';
import { createCatalogTranslator } from '../../utils/catalogText';

const t = createCatalogTranslator('AdminCatalog');

const TAG_CATEGORIES = ['INTEREST', 'OCCASION', 'RECIPIENT', 'AGE_GROUP'] as const;

type TagCategory = (typeof TAG_CATEGORIES)[number];

const parseTagCategory = (raw: string): TagCategory => {
  if (raw === 'OCCASION' || raw === 'RECIPIENT' || raw === 'AGE_GROUP') {
    return raw;
  }
  return 'INTEREST';
};

/**
 * Hiển thị hai khung quản trị song song cho Tag và Ý nghĩa món quà.
 *
 * @param props - Danh sách Tag/Ý nghĩa quản trị và callbacks CRUD.
 * @returns Giao diện Tab 3 Tag & Ý nghĩa.
 */
export const AdminTaxonomyTab = (props: {
  tags: CatalogTagSummary[];
  meanings: CatalogMeaningSummary[];
  onCreateTag: (payload: CreateTagPayload) => Promise<void>;
  onUpdateTag: (id: number, payload: UpdateTagPayload) => Promise<void>;
  onDeleteTag: (id: number) => Promise<void>;
  onCreateMeaning: (payload: CreateMeaningPayload) => Promise<void>;
  onUpdateMeaning: (id: number, payload: UpdateMeaningPayload) => Promise<void>;
  onDeleteMeaning: (id: number) => Promise<void>;
}) => {
  const [tagName, setTagName] = useState('');
  const [tagCategory, setTagCategory] = useState<(typeof TAG_CATEGORIES)[number]>('INTEREST');
  const [meaningName, setMeaningName] = useState('');
  const [meaningDesc, setMeaningDesc] = useState('');
  const [meaningQuote, setMeaningQuote] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleAddTag = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    const parsed = TagFormSchema.safeParse({
      name: tagName,
      category: tagCategory,
      isActive: true,
    });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? t('taxonomy_validation_error'));
      return;
    }
    setBusy(true);
    try {
      await props.onCreateTag(parsed.data);
      setTagName('');
    } catch (error) {
      setErrorMsg(resolveCatalogErrorMessage(error, t('taxonomy_save_error')).message);
    } finally {
      setBusy(false);
    }
  };

  const handleAddMeaning = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    const parsed = MeaningFormSchema.safeParse({
      name: meaningName,
      description: meaningDesc,
      defaultQuote: meaningQuote.trim() || undefined,
      isActive: true,
    });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? t('taxonomy_validation_error'));
      return;
    }
    setBusy(true);
    try {
      await props.onCreateMeaning(parsed.data);
      setMeaningName('');
      setMeaningDesc('');
      setMeaningQuote('');
    } catch (error) {
      setErrorMsg(resolveCatalogErrorMessage(error, t('taxonomy_save_error')).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-5">
      {errorMsg && <InlineAlert variant="error" message={errorMsg} />}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Cột 1: Quản lý Tags */}
        <section className="flex flex-col gap-4 rounded-[24px] border border-[#ECE6DA] bg-white p-5 shadow-xs">
          <div>
            <h2 className="text-lg font-black text-[#23272D]">
              {t('taxonomy_tags_title')} ({props.tags.length})
            </h2>
            <p className="text-xs font-medium text-[#7D828A]">{t('taxonomy_tags_subtitle')}</p>
          </div>

          <form
            onSubmit={(e) => {
              void handleAddTag(e);
            }}
            className="flex flex-wrap gap-2"
          >
            <input
              type="text"
              value={tagName}
              onChange={(e) => {
                setTagName(e.target.value);
              }}
              placeholder={t('taxonomy_tag_placeholder')}
              className="h-10 min-w-[160px] flex-1 rounded-xl border border-[#ECE6DA] bg-[#FCF9F2] px-3 text-xs font-medium outline-none focus:border-[#EF6B5B] focus:bg-white"
            />
            <select
              value={tagCategory}
              onChange={(e) => {
                setTagCategory(parseTagCategory(e.target.value));
              }}
              className="h-10 rounded-xl border border-[#ECE6DA] bg-[#FCF9F2] px-3 text-xs font-bold outline-none focus:border-[#EF6B5B]"
            >
              {TAG_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            <button
              type="submit"
              disabled={busy}
              className="inline-flex h-10 cursor-pointer items-center gap-1 rounded-xl bg-[#EF6B5B] px-4 text-xs font-extrabold text-white hover:bg-[#D95D4C]"
            >
              <PlusIcon size={14} />
              <span>{t('add_button')}</span>
            </button>
          </form>

          <div className="flex max-h-[420px] flex-col divide-y divide-[#ECE6DA] overflow-y-auto pr-1">
            {props.tags.map((tag) => (
              <div key={tag.id} className="flex items-center justify-between gap-2 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-xs font-bold text-[#23272D]">{tag.name}</p>
                  <p className="font-mono text-[11px] text-[#7D828A]">
                    {tag.slug} · {tag.category}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      void props.onUpdateTag(tag.id, { isActive: !(tag.isActive ?? true) });
                    }}
                    className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                      tag.isActive === false
                        ? 'bg-[#F3EFE6] text-[#7D828A]'
                        : 'bg-[#ECFDF5] text-[#15803D]'
                    }`}
                  >
                    {tag.isActive === false ? 'OFF' : 'ON'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void props.onDeleteTag(tag.id);
                    }}
                    aria-label={`${t('delete_action')} ${tag.name}`}
                    className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-[#C83E3B] hover:bg-[#FEF2F2]"
                  >
                    <TrashIcon size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Cột 2: Quản lý Ý nghĩa Món quà */}
        <section className="flex flex-col gap-4 rounded-[24px] border border-[#ECE6DA] bg-white p-5 shadow-xs">
          <div>
            <h2 className="text-lg font-black text-[#23272D]">
              {t('taxonomy_meanings_title')} ({props.meanings.length})
            </h2>
            <p className="text-xs font-medium text-[#7D828A]">{t('taxonomy_meanings_subtitle')}</p>
          </div>

          <form
            onSubmit={(e) => {
              void handleAddMeaning(e);
            }}
            className="flex flex-col gap-2"
          >
            <input
              type="text"
              value={meaningName}
              onChange={(e) => {
                setMeaningName(e.target.value);
              }}
              placeholder={t('taxonomy_meaning_name_placeholder')}
              className="h-10 rounded-xl border border-[#ECE6DA] bg-[#FCF9F2] px-3 text-xs font-medium outline-none focus:border-[#EF6B5B] focus:bg-white"
            />
            <input
              type="text"
              value={meaningDesc}
              onChange={(e) => {
                setMeaningDesc(e.target.value);
              }}
              placeholder={t('taxonomy_meaning_desc_placeholder')}
              className="h-10 rounded-xl border border-[#ECE6DA] bg-[#FCF9F2] px-3 text-xs font-medium outline-none focus:border-[#EF6B5B] focus:bg-white"
            />
            <div className="flex gap-2">
              <input
                type="text"
                value={meaningQuote}
                onChange={(e) => {
                  setMeaningQuote(e.target.value);
                }}
                placeholder={t('taxonomy_meaning_quote_placeholder')}
                className="h-10 flex-1 rounded-xl border border-[#ECE6DA] bg-[#FCF9F2] px-3 text-xs font-medium outline-none focus:border-[#EF6B5B] focus:bg-white"
              />
              <button
                type="submit"
                disabled={busy}
                className="inline-flex h-10 cursor-pointer items-center gap-1 rounded-xl bg-[#EF6B5B] px-4 text-xs font-extrabold text-white hover:bg-[#D95D4C]"
              >
                <PlusIcon size={14} />
                <span>{t('add_button')}</span>
              </button>
            </div>
          </form>

          <div className="flex max-h-[370px] flex-col divide-y divide-[#ECE6DA] overflow-y-auto pr-1">
            {props.meanings.map((meaning) => (
              <div key={meaning.id} className="flex items-start justify-between gap-2 py-3">
                <div className="min-w-0 space-y-0.5">
                  <p className="text-xs font-bold text-[#23272D]">
                    {meaning.name}{' '}
                    <span className="font-mono font-normal text-[#7D828A]">({meaning.slug})</span>
                  </p>
                  <p className="text-xs text-[#4B5058]">{meaning.description}</p>
                  {meaning.defaultQuote && (
                    <p className="text-[11px] text-[#D95D4C] italic">“{meaning.defaultQuote}”</p>
                  )}
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => {
                      void props.onUpdateMeaning(meaning.id, {
                        isActive: !(meaning.isActive ?? true),
                      });
                    }}
                    className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
                      meaning.isActive === false
                        ? 'bg-[#F3EFE6] text-[#7D828A]'
                        : 'bg-[#ECFDF5] text-[#15803D]'
                    }`}
                  >
                    {meaning.isActive === false ? 'OFF' : 'ON'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      void props.onDeleteMeaning(meaning.id);
                    }}
                    aria-label={`${t('delete_action')} ${meaning.name}`}
                    className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-[#C83E3B] hover:bg-[#FEF2F2]"
                  >
                    <TrashIcon size={13} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
