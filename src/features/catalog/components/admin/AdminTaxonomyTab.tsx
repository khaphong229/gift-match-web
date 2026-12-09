/**
 * Màn hình Admin 03b / Quản lý Tag & Ý nghĩa món quà (/admin/tags-meanings — Figma 115:2147).
 *
 * Kết nối trực tiếp SVC-2 (`/admin/tags`, `/admin/meanings`, `/admin/products` để thống kê số lượng SP).
 */

'use client';

import { useEffect, useState } from 'react';
import { AdminPageHeader } from '@/components/admin';
import { CloseIcon, PlusIcon, TrashIcon } from '@/components/icons';
import type { SelectOption } from '@/components/ui';
import { InlineAlert, Modal, Select } from '@/components/ui';
import { MeaningFormSchema, TagFormSchema } from '@/validations/CatalogValidation';
import { catalogApi } from '../../services/catalogApi';
import type { CatalogMeaningSummary, CatalogProductItem, CatalogTagSummary } from '../../types';
import { resolveCatalogErrorMessage } from '../../utils/catalogHelpers';
import { createCatalogTranslator } from '../../utils/catalogText';

const t = createCatalogTranslator('AdminCatalog');

type TagCategory = 'INTEREST' | 'OCCASION' | 'RELATIONSHIP' | 'AGE_GROUP';

const TAG_CATEGORY_OPTIONS: SelectOption<TagCategory>[] = [
  { value: 'INTEREST', label: 'Sở thích & Loại quà (INTEREST)' },
  { value: 'OCCASION', label: 'Mục đích & Dịp tặng (OCCASION)' },
  { value: 'RELATIONSHIP', label: 'Đối tượng & Mối quan hệ (RELATIONSHIP)' },
  { value: 'AGE_GROUP', label: 'Độ tuổi (AGE_GROUP)' },
];

const collectIssueMap = (
  issues: readonly { path: readonly PropertyKey[]; message: string }[],
): Record<string, string> => {
  const map: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? '');
    if (key && !map[key]) {
      map[key] = issue.message;
    }
  }
  return map;
};

const CATEGORY_GROUP_META: {
  key: string;
  title: string;
  match: (category: string) => boolean;
}[] = [
  {
    key: 'INTEREST',
    title: 'Sở thích (INTEREST)',
    match: (cat) => cat.toUpperCase() === 'INTEREST',
  },
  {
    key: 'OCCASION',
    title: 'Dịp tặng (OCCASION)',
    match: (cat) => cat.toUpperCase() === 'OCCASION',
  },
  {
    key: 'RELATIONSHIP',
    title: 'Mối quan hệ (RELATIONSHIP)',
    match: (cat) => ['RECIPIENT', 'RELATIONSHIP'].includes(cat.toUpperCase()),
  },
  {
    key: 'OTHER',
    title: 'Nhóm khác (AGE_GROUP)',
    match: (cat) =>
      !['INTEREST', 'OCCASION', 'RECIPIENT', 'RELATIONSHIP'].includes(cat.toUpperCase()),
  },
];

const countProductsByTag = (products: CatalogProductItem[]): Record<string, number> => {
  const counts: Record<string, number> = {};
  for (const product of products) {
    for (const slug of product.tagSlugs) {
      counts[slug] = (counts[slug] ?? 0) + 1;
    }
  }
  return counts;
};

const countProductsByMeaning = (products: CatalogProductItem[]): Record<string, number> => {
  const counts: Record<string, number> = {};
  for (const product of products) {
    for (const slug of product.meaningSlugs) {
      counts[slug] = (counts[slug] ?? 0) + 1;
    }
  }
  return counts;
};

const getTaxonomyInputClass = (hasError: boolean): string =>
  hasError ? 'border-gm-error bg-gm-error-soft/40' : 'border-gm-outline';

const AddTagModal = (props: {
  isOpen: boolean;
  busy: boolean;
  tagName: string;
  tagCategory: TagCategory;
  modalError: string | null;
  fieldErrors: Record<string, string>;
  onClose: () => void;
  onChangeName: (value: string) => void;
  onChangeCategory: (value: TagCategory) => void;
  onSubmit: (e: React.SyntheticEvent<HTMLFormElement>) => void;
}) => (
  <Modal isOpen={props.isOpen} onClose={props.onClose} title="Thêm Tag phân loại mới" size="sm">
    <form onSubmit={props.onSubmit} noValidate className="flex flex-col gap-4">
      {props.modalError && <InlineAlert variant="error" message={props.modalError} />}

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <label htmlFor="modal-tag-name" className="text-xs font-bold text-gm-ink-secondary">
            Tên Tag <span className="text-gm-error">*</span>
          </label>
          <span className="text-[11px] font-semibold text-gm-ink-muted">
            {props.tagName.length}/100
          </span>
        </div>
        <input
          id="modal-tag-name"
          type="text"
          maxLength={100}
          value={props.tagName}
          onChange={(e) => {
            props.onChangeName(e.target.value);
          }}
          placeholder={t('taxonomy_tag_placeholder')}
          className={`h-10 rounded-xl border bg-gm-canvas px-3 text-base font-medium text-gm-ink outline-none focus:border-gm-primary focus:bg-white sm:text-sm ${getTaxonomyInputClass(Boolean(props.fieldErrors.name))}`}
        />
        {props.fieldErrors.name && (
          <p className="text-xs font-semibold text-gm-error" role="alert">
            {props.fieldErrors.name}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="modal-tag-cat" className="text-xs font-bold text-gm-ink-secondary">
          Nhóm phân loại <span className="text-gm-error">*</span>
        </label>
        <Select
          id="modal-tag-cat"
          ariaLabel="Nhóm phân loại Tag"
          fullWidth
          size="md"
          tone="surface"
          value={props.tagCategory}
          options={TAG_CATEGORY_OPTIONS}
          onChange={props.onChangeCategory}
        />
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={props.onClose}
          className="h-10 cursor-pointer rounded-full border border-gm-outline bg-white px-5 text-xs font-bold text-gm-ink hover:bg-gm-canvas"
        >
          Hủy
        </button>
        <button
          type="submit"
          disabled={props.busy}
          className="h-10 cursor-pointer rounded-full bg-gm-primary px-6 text-xs font-bold text-white hover:bg-gm-primary-hover disabled:opacity-50"
        >
          {props.busy ? t('saving_button') : 'Tạo Tag'}
        </button>
      </div>
    </form>
  </Modal>
);

const AddMeaningModal = (props: {
  isOpen: boolean;
  busy: boolean;
  meaningName: string;
  meaningDesc: string;
  meaningQuote: string;
  modalError: string | null;
  fieldErrors: Record<string, string>;
  onClose: () => void;
  onChangeName: (value: string) => void;
  onChangeDesc: (value: string) => void;
  onChangeQuote: (value: string) => void;
  onSubmit: (e: React.SyntheticEvent<HTMLFormElement>) => void;
}) => (
  <Modal isOpen={props.isOpen} onClose={props.onClose} title="Thêm Ý nghĩa món quà mới" size="md">
    <form onSubmit={props.onSubmit} noValidate className="flex flex-col gap-4">
      {props.modalError && <InlineAlert variant="error" message={props.modalError} />}

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <label htmlFor="modal-meaning-name" className="text-xs font-bold text-gm-ink-secondary">
            Tên ý nghĩa <span className="text-gm-error">*</span>
          </label>
          <span className="text-[11px] font-semibold text-gm-ink-muted">
            {props.meaningName.length}/100
          </span>
        </div>
        <input
          id="modal-meaning-name"
          type="text"
          maxLength={100}
          value={props.meaningName}
          onChange={(e) => {
            props.onChangeName(e.target.value);
          }}
          placeholder={t('taxonomy_meaning_name_placeholder')}
          className={`h-10 rounded-xl border bg-gm-canvas px-3 text-base font-medium text-gm-ink outline-none focus:border-gm-primary focus:bg-white sm:text-sm ${getTaxonomyInputClass(Boolean(props.fieldErrors.name))}`}
        />
        {props.fieldErrors.name && (
          <p className="text-xs font-semibold text-gm-error" role="alert">
            {props.fieldErrors.name}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <label htmlFor="modal-meaning-desc" className="text-xs font-bold text-gm-ink-secondary">
            Mô tả ý nghĩa <span className="text-gm-error">*</span>
          </label>
          <span className="text-[11px] font-semibold text-gm-ink-muted">
            {props.meaningDesc.length}/500
          </span>
        </div>
        <input
          id="modal-meaning-desc"
          type="text"
          maxLength={500}
          value={props.meaningDesc}
          onChange={(e) => {
            props.onChangeDesc(e.target.value);
          }}
          placeholder={t('taxonomy_meaning_desc_placeholder')}
          className={`h-10 rounded-xl border bg-gm-canvas px-3 text-base font-medium text-gm-ink outline-none focus:border-gm-primary focus:bg-white sm:text-sm ${getTaxonomyInputClass(Boolean(props.fieldErrors.description))}`}
        />
        {props.fieldErrors.description && (
          <p className="text-xs font-semibold text-gm-error" role="alert">
            {props.fieldErrors.description}
          </p>
        )}
      </div>

      <div className="flex flex-col gap-1.5">
        <div className="flex items-center justify-between">
          <label htmlFor="modal-meaning-quote" className="text-xs font-bold text-gm-ink-secondary">
            Câu chúc mẫu mặc định
          </label>
          <span className="text-[11px] font-semibold text-gm-ink-muted">
            {props.meaningQuote.length}/300
          </span>
        </div>
        <textarea
          id="modal-meaning-quote"
          rows={3}
          maxLength={300}
          value={props.meaningQuote}
          onChange={(e) => {
            props.onChangeQuote(e.target.value);
          }}
          placeholder={t('taxonomy_meaning_quote_placeholder')}
          className={`rounded-xl border bg-gm-canvas p-3 text-base font-medium text-gm-ink outline-none focus:border-gm-primary focus:bg-white sm:text-sm ${getTaxonomyInputClass(Boolean(props.fieldErrors.defaultQuote))}`}
        />
        {props.fieldErrors.defaultQuote && (
          <p className="text-xs font-semibold text-gm-error" role="alert">
            {props.fieldErrors.defaultQuote}
          </p>
        )}
      </div>

      <div className="flex justify-end gap-2 pt-2">
        <button
          type="button"
          onClick={props.onClose}
          className="h-10 cursor-pointer rounded-full border border-gm-outline bg-white px-5 text-xs font-bold text-gm-ink hover:bg-gm-canvas"
        >
          Hủy
        </button>
        <button
          type="submit"
          disabled={props.busy}
          className="h-10 cursor-pointer rounded-full bg-gm-primary px-6 text-xs font-bold text-white hover:bg-gm-primary-hover disabled:opacity-50"
        >
          {props.busy ? t('saving_button') : 'Tạo Ý nghĩa'}
        </button>
      </div>
    </form>
  </Modal>
);

/**
 * Hiển thị màn hình Quản lý Tag & Ý nghĩa món quà 2 cột chuẩn Figma 115:2147.
 *
 * @returns Màn hình Admin 03b với chip Tag phân nhóm bên trái và thẻ Ý nghĩa món quà bên phải.
 */
export const AdminTaxonomyTab = () => {
  const [tags, setTags] = useState<CatalogTagSummary[]>([]);
  const [meanings, setMeanings] = useState<CatalogMeaningSummary[]>([]);
  const [products, setProducts] = useState<CatalogProductItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [noticeText, setNoticeText] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [isTagModalOpen, setIsTagModalOpen] = useState(false);
  const [isMeaningModalOpen, setIsMeaningModalOpen] = useState(false);

  const [tagName, setTagName] = useState('');
  const [tagCategory, setTagCategory] = useState<TagCategory>('INTEREST');
  const [tagModalError, setTagModalError] = useState<string | null>(null);
  const [tagFieldErrors, setTagFieldErrors] = useState<Record<string, string>>({});

  const [meaningName, setMeaningName] = useState('');
  const [meaningDesc, setMeaningDesc] = useState('');
  const [meaningQuote, setMeaningQuote] = useState('');
  const [meaningModalError, setMeaningModalError] = useState<string | null>(null);
  const [meaningFieldErrors, setMeaningFieldErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    let active = true;
    const loadTaxonomy = async () => {
      try {
        const [tagList, meaningList, prodList] = await Promise.all([
          catalogApi.listAdminTags(),
          catalogApi.listAdminMeanings(),
          catalogApi.listAdminProducts({ limit: 100 }).catch((): CatalogProductItem[] => []),
        ]);
        if (!active) {
          return;
        }
        setTags(tagList);
        setMeanings(meaningList);
        setProducts(prodList);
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
    void loadTaxonomy();
    return () => {
      active = false;
    };
  }, []);

  const tagCounts = countProductsByTag(products);
  const meaningCounts = countProductsByMeaning(products);
  const activeTagCount = tags.filter((item) => item.isActive !== false).length;

  const handleAddTag = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    setTagModalError(null);
    setTagFieldErrors({});
    const parsed = TagFormSchema.safeParse({
      name: tagName,
      category: tagCategory,
      isActive: true,
    });
    if (!parsed.success) {
      setTagFieldErrors(collectIssueMap(parsed.error.issues));
      setTagModalError(parsed.error.issues[0]?.message ?? t('taxonomy_validation_error'));
      return;
    }
    setBusy(true);
    try {
      const created = await catalogApi.createTag(parsed.data);
      setTags((prev) => [...prev, created]);
      setTagName('');
      setTagModalError(null);
      setTagFieldErrors({});
      setIsTagModalOpen(false);
      setNoticeText(t('notice_taxonomy_saved'));
    } catch (error) {
      setTagModalError(resolveCatalogErrorMessage(error, t('taxonomy_save_error')).message);
    } finally {
      setBusy(false);
    }
  };

  const handleToggleTag = async (tag: CatalogTagSummary) => {
    try {
      const updated = await catalogApi.updateTag(tag.id, { isActive: !(tag.isActive ?? true) });
      setTags((prev) => prev.map((item) => (item.id === tag.id ? updated : item)));
    } catch (error) {
      setErrorMsg(resolveCatalogErrorMessage(error, t('taxonomy_save_error')).message);
    }
  };

  const handleDeleteTag = async (tagId: number) => {
    try {
      await catalogApi.deleteTag(tagId);
      setTags((prev) => prev.filter((item) => item.id !== tagId));
    } catch (error) {
      setErrorMsg(resolveCatalogErrorMessage(error, t('taxonomy_save_error')).message);
    }
  };

  const handleAddMeaning = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    setErrorMsg(null);
    setMeaningModalError(null);
    setMeaningFieldErrors({});
    const parsed = MeaningFormSchema.safeParse({
      name: meaningName,
      description: meaningDesc,
      defaultQuote: meaningQuote.trim() || undefined,
      isActive: true,
    });
    if (!parsed.success) {
      setMeaningFieldErrors(collectIssueMap(parsed.error.issues));
      setMeaningModalError(parsed.error.issues[0]?.message ?? t('taxonomy_validation_error'));
      return;
    }
    setBusy(true);
    try {
      const created = await catalogApi.createMeaning(parsed.data);
      setMeanings((prev) => [...prev, created]);
      setMeaningName('');
      setMeaningDesc('');
      setMeaningQuote('');
      setMeaningModalError(null);
      setMeaningFieldErrors({});
      setIsMeaningModalOpen(false);
      setNoticeText(t('notice_taxonomy_saved'));
    } catch (error) {
      setMeaningModalError(resolveCatalogErrorMessage(error, t('taxonomy_save_error')).message);
    } finally {
      setBusy(false);
    }
  };

  const handleToggleMeaning = async (meaning: CatalogMeaningSummary) => {
    try {
      const updated = await catalogApi.updateMeaning(meaning.id, {
        isActive: !(meaning.isActive ?? true),
      });
      setMeanings((prev) => prev.map((item) => (item.id === meaning.id ? updated : item)));
    } catch (error) {
      setErrorMsg(resolveCatalogErrorMessage(error, t('taxonomy_save_error')).message);
    }
  };

  const handleDeleteMeaning = async (meaningId: number) => {
    try {
      await catalogApi.deleteMeaning(meaningId);
      setMeanings((prev) => prev.filter((item) => item.id !== meaningId));
    } catch (error) {
      setErrorMsg(resolveCatalogErrorMessage(error, t('taxonomy_save_error')).message);
    }
  };

  return (
    <div className="flex w-full flex-col gap-5 pb-12">
      {/* Header chuẩn Figma 115:2235 */}
      <AdminPageHeader
        title="Quản lý Tag & Ý nghĩa món quà"
        actions={
          <>
            <button
              type="button"
              onClick={() => {
                setErrorMsg(null);
                setTagModalError(null);
                setTagFieldErrors({});
                setIsTagModalOpen(true);
              }}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full border border-gm-outline bg-white px-4 text-xs font-bold text-gm-ink transition-colors hover:border-gm-primary hover:bg-gm-canvas"
            >
              <PlusIcon size={14} />
              <span>Thêm Tag</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setErrorMsg(null);
                setMeaningModalError(null);
                setMeaningFieldErrors({});
                setIsMeaningModalOpen(true);
              }}
              className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-gm-primary px-4 text-xs font-bold text-white transition-colors hover:bg-gm-primary-hover"
            >
              <PlusIcon size={14} />
              <span>Thêm Ý nghĩa</span>
            </button>
          </>
        }
      />

      {errorMsg && <InlineAlert variant="error" message={errorMsg} />}
      {noticeText && <InlineAlert variant="success" message={noticeText} />}

      {/* Bố cục 2 cột chuẩn Figma 115:2240 */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Cột trái: Bộ Tag phân loại */}
        <section className="flex flex-col gap-4 rounded-[20px] border border-gm-outline bg-white p-4 sm:p-[22px] lg:col-span-5">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-base font-bold text-gm-ink">Bộ Tag phân loại</h2>
            <span className="text-xs font-semibold text-gm-ink-muted">
              {activeTagCount} tags đang hoạt động
            </span>
          </div>

          {isLoading ? (
            <div className="space-y-3">
              {[1, 2, 3].map((slot) => (
                <div key={slot} className="h-32 animate-pulse rounded-[16px] bg-gm-surface-muted" />
              ))}
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {CATEGORY_GROUP_META.map((group) => {
                const groupTags = tags.filter((tag) => group.match(tag.category));
                if (groupTags.length === 0 && group.key === 'OTHER') {
                  return null;
                }
                return (
                  <div
                    key={group.key}
                    className="flex flex-col gap-2.5 rounded-[16px] border border-gm-outline bg-gm-surface-muted p-3.5"
                  >
                    <div className="flex items-center justify-between text-xs font-bold text-gm-ink">
                      <span>{group.title}</span>
                      <span className="text-gm-ink-muted">{groupTags.length}</span>
                    </div>

                    {groupTags.length === 0 ? (
                      <p className="text-xs text-gm-ink-muted">Chưa có tag trong nhóm này.</p>
                    ) : (
                      <div className="flex flex-wrap gap-2">
                        {groupTags.map((tag) => {
                          const isOff = tag.isActive === false;
                          const productCount = tagCounts[tag.slug] ?? 0;
                          return (
                            <span
                              key={tag.id}
                              className={`inline-flex min-h-9 items-center gap-1 rounded-full border pr-1 pl-3 text-xs font-semibold transition-colors ${
                                isOff
                                  ? 'border-gm-outline bg-gm-canvas text-gm-ink-muted line-through'
                                  : 'border-gm-outline bg-white text-gm-ink'
                              }`}
                            >
                              <button
                                type="button"
                                onClick={() => {
                                  void handleToggleTag(tag);
                                }}
                                title={isOff ? 'Bấm để bật lại Tag' : 'Bấm để tạm tắt Tag'}
                                className="inline-flex min-h-8 cursor-pointer items-center py-1 pr-1 text-left hover:text-gm-primary-ink"
                              >
                                {tag.name}
                                {productCount > 0 ? ` · ${productCount}` : ''}
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  void handleDeleteTag(tag.id);
                                }}
                                aria-label={`${t('delete_action')} ${tag.name}`}
                                className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-gm-ink-muted hover:bg-gm-error-soft hover:text-gm-error"
                              >
                                <CloseIcon size={12} />
                              </button>
                            </span>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Cột phải: Ý nghĩa món quà */}
        <section className="flex flex-col gap-3 rounded-[20px] border border-gm-outline bg-white p-4 sm:p-[22px] lg:col-span-7">
          <div className="flex items-baseline justify-between gap-2 pb-1">
            <h2 className="text-base font-bold text-gm-ink">
              Ý nghĩa món quà ({meanings.length} thông điệp cốt lõi)
            </h2>
            <span className="text-xs font-semibold text-gm-ink-muted">
              Gắn cho Matching &amp; Catalog
            </span>
          </div>

          {isLoading && (
            <div className="space-y-3">
              {[1, 2, 3, 4].map((slot) => (
                <div key={slot} className="h-20 animate-pulse rounded-[16px] bg-gm-surface-muted" />
              ))}
            </div>
          )}

          {!isLoading && meanings.length === 0 && (
            <p className="py-8 text-center text-xs font-medium text-gm-ink-muted">
              Chưa có thông điệp ý nghĩa nào trong hệ thống.
            </p>
          )}

          {!isLoading && meanings.length > 0 && (
            <div className="flex flex-col gap-3">
              {meanings.map((meaning) => {
                const count = meaningCounts[meaning.slug] ?? 0;
                const isOff = meaning.isActive === false;
                return (
                  <div
                    key={meaning.id}
                    className="flex items-start justify-between gap-3 rounded-[16px] border border-gm-outline bg-gm-surface-muted px-4 py-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-bold text-gm-ink">{meaning.name}</span>
                        <span className="rounded-full bg-gm-primary-soft px-2.5 py-0.5 text-[11px] font-bold text-gm-primary-ink">
                          {count} SP
                        </span>
                      </div>
                      <p className="font-serif text-xs leading-relaxed text-gm-ink-secondary italic">
                        “{meaning.defaultQuote ?? meaning.description}”
                      </p>
                    </div>

                    <div className="flex shrink-0 items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => {
                          void handleToggleMeaning(meaning);
                        }}
                        className={`inline-flex min-h-9 cursor-pointer items-center rounded-full px-3 py-1 text-[11px] font-extrabold sm:min-h-0 sm:px-2.5 sm:py-0.5 ${
                          isOff
                            ? 'bg-white text-gm-ink-muted'
                            : 'bg-gm-success-soft text-gm-success'
                        }`}
                      >
                        {isOff ? 'Tạm ẩn' : 'Đang bật'}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          void handleDeleteMeaning(meaning.id);
                        }}
                        aria-label={`${t('delete_action')} ${meaning.name}`}
                        className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-gm-error hover:bg-gm-error-soft sm:h-7 sm:w-7"
                      >
                        <TrashIcon size={14} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      <AddTagModal
        isOpen={isTagModalOpen}
        busy={busy}
        tagName={tagName}
        tagCategory={tagCategory}
        modalError={tagModalError}
        fieldErrors={tagFieldErrors}
        onClose={() => {
          setIsTagModalOpen(false);
        }}
        onChangeName={(val) => {
          setTagName(val);
          if (tagFieldErrors.name) {
            setTagFieldErrors((prev) => ({ ...prev, name: '' }));
          }
        }}
        onChangeCategory={setTagCategory}
        onSubmit={(e) => {
          void handleAddTag(e);
        }}
      />

      <AddMeaningModal
        isOpen={isMeaningModalOpen}
        busy={busy}
        meaningName={meaningName}
        meaningDesc={meaningDesc}
        meaningQuote={meaningQuote}
        modalError={meaningModalError}
        fieldErrors={meaningFieldErrors}
        onClose={() => {
          setIsMeaningModalOpen(false);
        }}
        onChangeName={(val) => {
          setMeaningName(val);
          if (meaningFieldErrors.name) {
            setMeaningFieldErrors((prev) => ({ ...prev, name: '' }));
          }
        }}
        onChangeDesc={(val) => {
          setMeaningDesc(val);
          if (meaningFieldErrors.description) {
            setMeaningFieldErrors((prev) => ({ ...prev, description: '' }));
          }
        }}
        onChangeQuote={(val) => {
          setMeaningQuote(val);
          if (meaningFieldErrors.defaultQuote) {
            setMeaningFieldErrors((prev) => ({ ...prev, defaultQuote: '' }));
          }
        }}
        onSubmit={(e) => {
          void handleAddMeaning(e);
        }}
      />
    </div>
  );
};
