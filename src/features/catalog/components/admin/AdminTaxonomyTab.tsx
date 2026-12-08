/**
 * Màn hình Admin 03b / Quản lý Tag & Ý nghĩa món quà (/admin/tags-meanings — Figma 115:2147).
 *
 * Kết nối trực tiếp SVC-2 (`/admin/tags`, `/admin/meanings`, `/admin/products` để thống kê số lượng SP).
 */

'use client';

import { useEffect, useState } from 'react';
import { CloseIcon, PlusIcon, TrashIcon } from '@/components/icons';
import { InlineAlert, Modal } from '@/components/ui';
import { MeaningFormSchema, TagFormSchema } from '@/validations/CatalogValidation';
import { catalogApi } from '../../services/catalogApi';
import type { CatalogMeaningSummary, CatalogProductItem, CatalogTagSummary } from '../../types';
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
  const [meaningName, setMeaningName] = useState('');
  const [meaningDesc, setMeaningDesc] = useState('');
  const [meaningQuote, setMeaningQuote] = useState('');

  useEffect(() => {
    let active = true;
    const loadTaxonomy = async () => {
      try {
        const [tagList, meaningList, prodList] = await Promise.all([
          catalogApi.listAdminTags(),
          catalogApi.listAdminMeanings(),
          catalogApi.listAdminProducts({ limit: 200 }),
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
      const created = await catalogApi.createTag(parsed.data);
      setTags((prev) => [...prev, created]);
      setTagName('');
      setIsTagModalOpen(false);
      setNoticeText(t('notice_taxonomy_saved'));
    } catch (error) {
      setErrorMsg(resolveCatalogErrorMessage(error, t('taxonomy_save_error')).message);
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
      const created = await catalogApi.createMeaning(parsed.data);
      setMeanings((prev) => [...prev, created]);
      setMeaningName('');
      setMeaningDesc('');
      setMeaningQuote('');
      setIsMeaningModalOpen(false);
      setNoticeText(t('notice_taxonomy_saved'));
    } catch (error) {
      setErrorMsg(resolveCatalogErrorMessage(error, t('taxonomy_save_error')).message);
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
    <div className="mx-auto flex w-full max-w-[1168px] flex-col gap-5 pb-12">
      {/* Header chuẩn Figma 115:2235 */}
      <header className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-2xl font-bold tracking-tight text-gm-ink">
          Quản lý Tag &amp; Ý nghĩa món quà
        </h1>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setErrorMsg(null);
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
              setIsMeaningModalOpen(true);
            }}
            className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-gm-primary px-4 text-xs font-bold text-white transition-colors hover:bg-gm-primary-hover"
          >
            <PlusIcon size={14} />
            <span>Thêm Ý nghĩa</span>
          </button>
        </div>
      </header>

      {errorMsg && <InlineAlert variant="error" message={errorMsg} />}
      {noticeText && <InlineAlert variant="success" message={noticeText} />}

      {/* Bố cục 2 cột chuẩn Figma 115:2240 */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Cột trái: Bộ Tag phân loại */}
        <section className="flex flex-col gap-4 rounded-[20px] border border-gm-outline bg-white p-[22px] lg:col-span-5">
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
                              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold transition-colors ${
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
                                className="cursor-pointer hover:text-gm-primary-ink"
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
                                className="inline-flex h-4 w-4 cursor-pointer items-center justify-center rounded-full text-gm-ink-muted hover:bg-gm-error-soft hover:text-gm-error"
                              >
                                <CloseIcon size={10} />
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
        <section className="flex flex-col gap-3 rounded-[20px] border border-gm-outline bg-white p-[22px] lg:col-span-7">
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
                        className={`cursor-pointer rounded-full px-2.5 py-0.5 text-[10px] font-extrabold ${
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
                        className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-lg text-gm-error hover:bg-gm-error-soft"
                      >
                        <TrashIcon size={13} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Modal thêm Tag */}
      <Modal
        isOpen={isTagModalOpen}
        onClose={() => {
          setIsTagModalOpen(false);
        }}
        title="Thêm Tag phân loại mới"
        size="sm"
      >
        <form
          onSubmit={(e) => {
            void handleAddTag(e);
          }}
          className="flex flex-col gap-4"
        >
          <div className="flex flex-col gap-1.5">
            <label htmlFor="modal-tag-name" className="text-xs font-bold text-gm-ink-secondary">
              Tên Tag *
            </label>
            <input
              id="modal-tag-name"
              type="text"
              value={tagName}
              onChange={(e) => {
                setTagName(e.target.value);
              }}
              placeholder={t('taxonomy_tag_placeholder')}
              className="h-10 rounded-xl border border-gm-outline bg-gm-canvas px-3 text-sm font-medium text-gm-ink outline-none focus:border-gm-primary focus:bg-white"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="modal-tag-cat" className="text-xs font-bold text-gm-ink-secondary">
              Nhóm phân loại *
            </label>
            <select
              id="modal-tag-cat"
              value={tagCategory}
              onChange={(e) => {
                setTagCategory(parseTagCategory(e.target.value));
              }}
              className="h-10 rounded-xl border border-gm-outline bg-gm-canvas px-3 text-sm font-semibold text-gm-ink outline-none focus:border-gm-primary focus:bg-white"
            >
              {TAG_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setIsTagModalOpen(false);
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
              {busy ? t('saving_button') : 'Tạo Tag'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal thêm Ý nghĩa món quà */}
      <Modal
        isOpen={isMeaningModalOpen}
        onClose={() => {
          setIsMeaningModalOpen(false);
        }}
        title="Thêm Ý nghĩa món quà mới"
        size="md"
      >
        <form
          onSubmit={(e) => {
            void handleAddMeaning(e);
          }}
          className="flex flex-col gap-4"
        >
          <div className="flex flex-col gap-1.5">
            <label htmlFor="modal-meaning-name" className="text-xs font-bold text-gm-ink-secondary">
              Tên ý nghĩa *
            </label>
            <input
              id="modal-meaning-name"
              type="text"
              value={meaningName}
              onChange={(e) => {
                setMeaningName(e.target.value);
              }}
              placeholder={t('taxonomy_meaning_name_placeholder')}
              className="h-10 rounded-xl border border-gm-outline bg-gm-canvas px-3 text-sm font-medium text-gm-ink outline-none focus:border-gm-primary focus:bg-white"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label htmlFor="modal-meaning-desc" className="text-xs font-bold text-gm-ink-secondary">
              Mô tả ý nghĩa *
            </label>
            <input
              id="modal-meaning-desc"
              type="text"
              value={meaningDesc}
              onChange={(e) => {
                setMeaningDesc(e.target.value);
              }}
              placeholder={t('taxonomy_meaning_desc_placeholder')}
              className="h-10 rounded-xl border border-gm-outline bg-gm-canvas px-3 text-sm font-medium text-gm-ink outline-none focus:border-gm-primary focus:bg-white"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label
              htmlFor="modal-meaning-quote"
              className="text-xs font-bold text-gm-ink-secondary"
            >
              Câu chúc mẫu mặc định
            </label>
            <textarea
              id="modal-meaning-quote"
              rows={3}
              value={meaningQuote}
              onChange={(e) => {
                setMeaningQuote(e.target.value);
              }}
              placeholder={t('taxonomy_meaning_quote_placeholder')}
              className="rounded-xl border border-gm-outline bg-gm-canvas p-3 text-sm font-medium text-gm-ink outline-none focus:border-gm-primary focus:bg-white"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setIsMeaningModalOpen(false);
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
              {busy ? t('saving_button') : 'Tạo Ý nghĩa'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
