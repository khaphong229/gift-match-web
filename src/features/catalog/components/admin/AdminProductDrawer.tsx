/**
 * Slide-over Drawer tạo/sửa sản phẩm 2 cột kèm Live ProductCard Preview thời gian thực (M03 Admin).
 */

'use client';

import { useEffect, useState } from 'react';
import { CheckIcon, CloseIcon, SparkleIcon } from '@/components/icons';
import type { SelectOption } from '@/components/ui';
import { InlineAlert, ProductCard, Select } from '@/components/ui';
import { ProductFormSchema } from '@/validations/CatalogValidation';
import type {
  CatalogMeaningSummary,
  CatalogProductItem,
  CatalogTagSummary,
  CreateProductPayload,
  MerchantSource,
  ProductStatus,
  UpdateProductPayload,
} from '../../types';
import {
  computeDiscountPercent,
  formatMerchantDisplayName,
  isBareMarketplaceHomepageUrl,
  isSafeHttpsUrl,
  resolveCatalogErrorMessage,
} from '../../utils/catalogHelpers';
import { createCatalogTranslator } from '../../utils/catalogText';

const t = createCatalogTranslator('AdminCatalog');

const MERCHANT_SELECT_OPTIONS: SelectOption<MerchantSource>[] = [
  { value: 'SHOPEE', label: formatMerchantDisplayName('SHOPEE') },
  { value: 'TIKI', label: formatMerchantDisplayName('TIKI') },
  { value: 'TIKTOK', label: formatMerchantDisplayName('TIKTOK') },
  { value: 'LAZADA', label: formatMerchantDisplayName('LAZADA') },
];

const STATUS_SELECT_OPTIONS: SelectOption<ProductStatus>[] = [
  { value: 'ACTIVE', label: 'Đang bán (ACTIVE)' },
  { value: 'OUT_OF_STOCK', label: 'Tạm hết hàng (OUT_OF_STOCK)' },
  { value: 'HIDDEN', label: 'Đang ẩn (HIDDEN)' },
];

const getInputBorderClass = (hasError: boolean): string =>
  hasError
    ? 'border-gm-error bg-gm-error-soft/40 focus:border-gm-error focus:bg-white'
    : 'border-[#ECE6DA] bg-[#FCF9F2] focus:border-[#EF6B5B] focus:bg-white';

const FieldErrorText = (props: { message?: string }) =>
  props.message ? (
    <p className="text-[11px] font-semibold text-gm-error" role="alert">
      {props.message}
    </p>
  ) : null;

type ProductDraftState = {
  sku: string;
  name: string;
  priceText: string;
  originalPriceText: string;
  merchantSource: MerchantSource;
  affiliateUrl: string;
  thumbnailUrl: string;
  customMeaningText: string;
  description: string;
  status: ProductStatus;
  meaningSlugs: string[];
  tagSlugs: string[];
};

const toggleSlug = (current: string[], slug: string): string[] =>
  current.includes(slug) ? current.filter((item) => item !== slug) : [...current, slug];

const parseMerchantSource = (raw?: string): MerchantSource => {
  const upper = (raw ?? 'SHOPEE').toUpperCase();
  if (upper === 'TIKTOK' || upper === 'LAZADA' || upper === 'TIKI') {
    return upper;
  }
  return 'SHOPEE';
};

const DEFAULT_PRODUCT_DRAFT: ProductDraftState = {
  sku: '',
  name: '',
  priceText: '290000',
  originalPriceText: '350000',
  merchantSource: 'SHOPEE',
  affiliateUrl: '',
  thumbnailUrl: '',
  customMeaningText: '',
  description: '',
  status: 'ACTIVE',
  meaningSlugs: ['yeu-thuong'],
  tagSlugs: [],
};

const buildInitialDraft = (editing: CatalogProductItem | null): ProductDraftState => {
  if (!editing) {
    return DEFAULT_PRODUCT_DRAFT;
  }
  return {
    sku: editing.sku,
    name: editing.name,
    priceText: String(editing.price),
    originalPriceText: editing.originalPrice ? String(editing.originalPrice) : '',
    merchantSource: parseMerchantSource(editing.merchantSource),
    affiliateUrl: editing.affiliateUrl,
    thumbnailUrl: editing.thumbnailUrl,
    customMeaningText: editing.customMeaningText,
    description: editing.description ?? '',
    status: editing.status,
    meaningSlugs: editing.meaningSlugs,
    tagSlugs: editing.tagSlugs,
  };
};

const toUpdateProductPayload = (
  data: CreateProductPayload,
  status: ProductStatus,
): UpdateProductPayload => ({
  name: data.name,
  price: data.price,
  originalPrice: data.originalPrice,
  thumbnailUrl: data.thumbnailUrl,
  affiliateUrl: data.affiliateUrl,
  merchantSource: data.merchantSource,
  customMeaningText: data.customMeaningText,
  description: data.description,
  tagSlugs: data.tagSlugs,
  meaningSlugs: data.meaningSlugs,
  status,
});

const resolveSubmitLabel = (options: {
  submitting: boolean;
  isEditing: boolean;
  savingLabel: string;
  saveChangesLabel: string;
  createLabel: string;
}): string => {
  if (options.submitting) {
    return options.savingLabel;
  }
  return options.isEditing ? options.saveChangesLabel : options.createLabel;
};

const AdminProductPreviewColumn = (props: {
  editingProduct: CatalogProductItem | null;
  draft: ProductDraftState;
  meanings: CatalogMeaningSummary[];
}) => {
  const parsedPrice = Number(props.draft.priceText);
  const parsedOriginal =
    props.draft.originalPriceText.trim().length > 0
      ? Number(props.draft.originalPriceText)
      : undefined;
  const priceValid =
    props.draft.priceText.trim().length > 0 && Number.isInteger(parsedPrice) && parsedPrice > 0;
  const urlValid =
    isSafeHttpsUrl(props.draft.affiliateUrl) &&
    !isBareMarketplaceHomepageUrl(props.draft.affiliateUrl);
  const meaningValid =
    props.draft.customMeaningText.trim().length > 0 &&
    props.draft.customMeaningText.trim().length <= 300;
  const previewTitle = props.draft.name.trim() || t('drawer_preview_default_title');
  const previewPrice = Number.isFinite(parsedPrice) && parsedPrice > 0 ? parsedPrice : 0;
  const previewOriginal =
    parsedOriginal && Number.isFinite(parsedOriginal) ? parsedOriginal : undefined;
  const previewMeaningBadge = props.meanings.find((m) =>
    props.draft.meaningSlugs.includes(m.slug),
  )?.name;

  return (
    <div className="flex flex-col gap-4 lg:col-span-5">
      <div className="sticky top-0 flex flex-col gap-4 rounded-[24px] border border-[#ECE6DA] bg-white p-5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-extrabold tracking-wide text-[#7D828A] uppercase">
            {t('drawer_live_preview_title')}
          </span>
          <span className="rounded-full bg-[#ECFDF5] px-2.5 py-0.5 text-[11px] font-extrabold text-[#15803D]">
            Realtime
          </span>
        </div>

        <ProductCard
          id={props.editingProduct ? String(props.editingProduct.id) : 'preview'}
          href="#preview"
          title={previewTitle}
          price={previewPrice}
          originalPrice={previewOriginal}
          imageUrl={
            isSafeHttpsUrl(props.draft.thumbnailUrl) ? props.draft.thumbnailUrl.trim() : undefined
          }
          discountPercent={computeDiscountPercent(previewPrice, previewOriginal)}
          badgeLabel={previewMeaningBadge}
          meaningQuote={
            props.draft.customMeaningText.trim()
              ? `“${props.draft.customMeaningText.trim()}”`
              : undefined
          }
          merchantName={formatMerchantDisplayName(props.draft.merchantSource)}
          deliveryBadge={
            props.editingProduct ? `${props.editingProduct.clickCount} lượt mua` : 'Sản phẩm mới'
          }
        />

        <div className="flex flex-col gap-2 rounded-2xl border border-[#ECE6DA] bg-[#FCF9F2] p-3.5 text-xs">
          <p className="font-extrabold text-[#23272D]">{t('drawer_checklist_title')}</p>
          <div
            className={`flex items-center gap-2 font-semibold ${priceValid ? 'text-[#15803D]' : 'text-[#C83E3B]'}`}
          >
            <CheckIcon size={14} />
            <span>{t('drawer_rule_price')}</span>
          </div>
          <div
            className={`flex items-center gap-2 font-semibold ${urlValid ? 'text-[#15803D]' : 'text-[#C83E3B]'}`}
          >
            <CheckIcon size={14} />
            <span>{t('drawer_rule_https')}</span>
          </div>
          <div
            className={`flex items-center gap-2 font-semibold ${meaningValid ? 'text-[#15803D]' : 'text-[#C83E3B]'}`}
          >
            <CheckIcon size={14} />
            <span>{t('drawer_rule_meaning')}</span>
          </div>
        </div>
      </div>
    </div>
  );
};

const AdminProductFormFields = (props: {
  draft: ProductDraftState;
  isEditing: boolean;
  tags: CatalogTagSummary[];
  meanings: CatalogMeaningSummary[];
  formError: string | null;
  fieldErrors: Partial<Record<string, string>>;
  onPatch: (patch: Partial<ProductDraftState>) => void;
  onSubmit: (e: React.SyntheticEvent<HTMLFormElement>) => void;
}) => (
  <form
    id="admin-product-drawer-form"
    onSubmit={props.onSubmit}
    noValidate
    className="flex flex-col gap-4 rounded-[24px] border border-[#ECE6DA] bg-white p-5 lg:col-span-7"
  >
    {props.formError && <InlineAlert variant="error" message={props.formError} />}

    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div className="flex flex-col gap-1.5 text-xs font-bold text-[#23272D]">
        <label htmlFor="admin-product-sku-input">
          {t('field_sku')} <span className="text-gm-error">*</span>
        </label>
        <input
          id="admin-product-sku-input"
          type="text"
          value={props.draft.sku}
          disabled={props.isEditing}
          onChange={(e) => {
            props.onPatch({ sku: e.target.value });
          }}
          placeholder="GM-TEA-2026"
          className={`h-10 rounded-xl border px-3 text-base font-medium outline-none disabled:opacity-60 sm:text-sm ${getInputBorderClass(Boolean(props.fieldErrors.sku))}`}
        />
        <FieldErrorText message={props.fieldErrors.sku} />
      </div>

      <div className="flex flex-col gap-1.5 text-xs font-bold text-[#23272D]">
        <label htmlFor="admin-product-merchant-select">
          {t('field_merchant')} <span className="text-gm-error">*</span>
        </label>
        <Select
          id="admin-product-merchant-select"
          ariaLabel={t('field_merchant')}
          fullWidth
          size="md"
          tone="surface"
          value={props.draft.merchantSource}
          options={MERCHANT_SELECT_OPTIONS}
          onChange={(nextMerchant) => {
            props.onPatch({ merchantSource: nextMerchant });
          }}
        />
      </div>
    </div>

    <div className="flex flex-col gap-1.5 text-xs font-bold text-[#23272D]">
      <label htmlFor="admin-product-name-input">
        {t('field_name')} <span className="text-gm-error">*</span>
      </label>
      <input
        id="admin-product-name-input"
        type="text"
        value={props.draft.name}
        onChange={(e) => {
          props.onPatch({ name: e.target.value });
        }}
        placeholder={t('field_name_placeholder')}
        className={`h-10 rounded-xl border px-3 text-base font-medium outline-none sm:text-sm ${getInputBorderClass(Boolean(props.fieldErrors.name))}`}
      />
      <FieldErrorText message={props.fieldErrors.name} />
    </div>

    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <div className="flex flex-col gap-1.5 text-xs font-bold text-[#23272D]">
        <label htmlFor="admin-product-price-input">
          {t('field_price')} <span className="text-gm-error">*</span>
        </label>
        <input
          id="admin-product-price-input"
          type="number"
          min={1}
          value={props.draft.priceText}
          onChange={(e) => {
            props.onPatch({ priceText: e.target.value });
          }}
          className={`h-10 rounded-xl border px-3 text-base font-medium outline-none sm:text-sm ${getInputBorderClass(Boolean(props.fieldErrors.price))}`}
        />
        <FieldErrorText message={props.fieldErrors.price} />
      </div>

      <div className="flex flex-col gap-1.5 text-xs font-bold text-[#23272D]">
        <label htmlFor="admin-product-original-price-input">{t('field_original_price')}</label>
        <input
          id="admin-product-original-price-input"
          type="number"
          min={0}
          value={props.draft.originalPriceText}
          onChange={(e) => {
            props.onPatch({ originalPriceText: e.target.value });
          }}
          className={`h-10 rounded-xl border px-3 text-base font-medium outline-none sm:text-sm ${getInputBorderClass(Boolean(props.fieldErrors.originalPrice))}`}
        />
        <FieldErrorText message={props.fieldErrors.originalPrice} />
      </div>
    </div>

    <div className="flex flex-col gap-1.5 text-xs font-bold text-[#23272D]">
      <label htmlFor="admin-product-affiliate-input">
        {t('field_affiliate_url')} <span className="text-gm-error">*</span>
      </label>
      <input
        id="admin-product-affiliate-input"
        type="url"
        value={props.draft.affiliateUrl}
        onChange={(e) => {
          props.onPatch({ affiliateUrl: e.target.value });
        }}
        placeholder="https://shopee.vn/ten-san-pham-i.12345.67890"
        className={`h-10 rounded-xl border px-3 text-base font-medium outline-none sm:text-sm ${getInputBorderClass(Boolean(props.fieldErrors.affiliateUrl))}`}
      />
      <FieldErrorText message={props.fieldErrors.affiliateUrl} />
    </div>

    <div className="flex flex-col gap-1.5 text-xs font-bold text-[#23272D]">
      <label htmlFor="admin-product-thumbnail-input">{t('field_thumbnail_url')}</label>
      <input
        id="admin-product-thumbnail-input"
        type="url"
        value={props.draft.thumbnailUrl}
        onChange={(e) => {
          props.onPatch({ thumbnailUrl: e.target.value });
        }}
        placeholder="https://images.unsplash.com/..."
        className={`h-10 rounded-xl border px-3 text-base font-medium outline-none sm:text-sm ${getInputBorderClass(Boolean(props.fieldErrors.thumbnailUrl))}`}
      />
      <FieldErrorText message={props.fieldErrors.thumbnailUrl} />
    </div>

    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between text-xs font-bold text-[#23272D]">
        <label htmlFor="admin-product-meaning-input">
          {t('field_meaning_text')} <span className="text-gm-error">*</span>
        </label>
        <span className="text-[11px] font-semibold text-[#7D828A]">
          {props.draft.customMeaningText.length}/300
        </span>
      </div>
      <textarea
        id="admin-product-meaning-input"
        rows={2}
        value={props.draft.customMeaningText}
        onChange={(e) => {
          props.onPatch({ customMeaningText: e.target.value });
        }}
        placeholder={t('field_meaning_placeholder')}
        className={`rounded-xl border p-3 text-base font-medium outline-none sm:text-sm ${getInputBorderClass(Boolean(props.fieldErrors.customMeaningText))}`}
      />
      <FieldErrorText message={props.fieldErrors.customMeaningText} />
    </div>

    {props.isEditing && (
      <div className="flex flex-col gap-1.5 text-xs font-bold text-[#23272D]">
        <label htmlFor="admin-product-status-select">{t('field_status')}</label>
        <Select
          id="admin-product-status-select"
          ariaLabel={t('field_status')}
          fullWidth
          size="md"
          tone="surface"
          value={props.draft.status}
          options={STATUS_SELECT_OPTIONS}
          onChange={(nextStatus) => {
            props.onPatch({ status: nextStatus });
          }}
        />
      </div>
    )}

    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-bold text-[#23272D]">{t('field_meanings_select')}</span>
      <div className="flex flex-wrap gap-1.5">
        {props.meanings.map((meaning) => {
          const picked = props.draft.meaningSlugs.includes(meaning.slug);
          return (
            <button
              key={meaning.id}
              type="button"
              onClick={() => {
                props.onPatch({
                  meaningSlugs: toggleSlug(props.draft.meaningSlugs, meaning.slug),
                });
              }}
              className={`inline-flex min-h-9 cursor-pointer items-center rounded-full px-3 py-1.5 text-xs font-bold transition-colors sm:min-h-0 sm:py-1 ${
                picked
                  ? 'bg-[#EF6B5B] text-white'
                  : 'bg-[#FDE8E1]/60 text-[#D95D4C] hover:bg-[#FDE8E1]'
              }`}
            >
              {meaning.name}
            </button>
          );
        })}
      </div>
    </div>

    <div className="flex flex-col gap-1.5">
      <span className="text-xs font-bold text-[#23272D]">{t('field_tags_select')}</span>
      <div className="flex max-h-28 flex-wrap gap-1.5 overflow-y-auto rounded-xl border border-[#ECE6DA] bg-[#FCF9F2] p-2.5">
        {props.tags.map((tag) => {
          const picked = props.draft.tagSlugs.includes(tag.slug);
          return (
            <button
              key={tag.id}
              type="button"
              onClick={() => {
                props.onPatch({ tagSlugs: toggleSlug(props.draft.tagSlugs, tag.slug) });
              }}
              className={`inline-flex min-h-8 cursor-pointer items-center rounded-full px-3 py-1.5 text-xs font-bold transition-colors sm:min-h-0 sm:px-2.5 sm:py-1 sm:text-[11px] ${
                picked ? 'bg-[#23272D] text-white' : 'bg-white text-[#4B5058] hover:bg-[#F3EFE6]'
              }`}
            >
              #{tag.name}
            </button>
          );
        })}
      </div>
    </div>

    <label className="flex flex-col gap-1.5 text-xs font-bold text-[#23272D]">
      <span>{t('field_description')}</span>
      <textarea
        rows={2}
        value={props.draft.description}
        onChange={(e) => {
          props.onPatch({ description: e.target.value });
        }}
        className="rounded-xl border border-[#ECE6DA] bg-[#FCF9F2] p-3 text-base font-medium outline-none focus:border-[#EF6B5B] focus:bg-white sm:text-sm"
      />
    </label>
  </form>
);

/**
 * Hiển thị Slide-over Drawer 2 cột (Form nhập liệu bên trái + Live ProductCard Preview bên phải).
 *
 * @param props - Sản phẩm đang sửa (null nếu tạo mới), danh mục Tag/Ý nghĩa và callbacks lưu/đóng.
 * @returns Ngăn kéo tạo/sửa sản phẩm chuẩn Warm-Cream & Coral.
 */
export const AdminProductDrawer = (props: {
  editingProduct: CatalogProductItem | null;
  tags: CatalogTagSummary[];
  meanings: CatalogMeaningSummary[];
  onClose: () => void;
  onCreate: (payload: CreateProductPayload) => Promise<void>;
  onUpdate: (id: number, payload: UpdateProductPayload) => Promise<void>;
}) => {
  const editing = props.editingProduct;

  const [draft, setDraft] = useState<ProductDraftState>(() => buildInitialDraft(editing));
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<string, string>>>({});
  const { onClose } = props;

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !submitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose, submitting]);

  const handlePatch = (patch: Partial<ProductDraftState>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
    setFieldErrors((prev) => {
      const next = { ...prev };
      if ('sku' in patch) {
        delete next.sku;
      }
      if ('name' in patch) {
        delete next.name;
      }
      if ('priceText' in patch) {
        delete next.price;
      }
      if ('originalPriceText' in patch) {
        delete next.originalPrice;
      }
      if ('affiliateUrl' in patch) {
        delete next.affiliateUrl;
      }
      if ('thumbnailUrl' in patch) {
        delete next.thumbnailUrl;
      }
      if ('customMeaningText' in patch) {
        delete next.customMeaningText;
      }
      return next;
    });
  };

  const handleSubmit = async (e: React.SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const parsedPrice =
      draft.priceText.trim().length > 0 ? Number(draft.priceText.trim()) : Number.NaN;
    const parsedOriginalPrice =
      draft.originalPriceText.trim().length > 0
        ? Number(draft.originalPriceText.trim())
        : undefined;

    const parsed = ProductFormSchema.safeParse({
      sku: editing ? editing.sku : draft.sku,
      name: draft.name,
      price: parsedPrice,
      originalPrice: parsedOriginalPrice,
      merchantSource: draft.merchantSource,
      affiliateUrl: draft.affiliateUrl,
      thumbnailUrl: draft.thumbnailUrl.trim() || undefined,
      customMeaningText: draft.customMeaningText,
      description: draft.description.trim() || undefined,
      tagSlugs: draft.tagSlugs,
      meaningSlugs: draft.meaningSlugs,
    });

    if (!parsed.success) {
      const nextErrors: Partial<Record<string, string>> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? '');
        if (key && !nextErrors[key]) {
          nextErrors[key] =
            key === 'price' && draft.priceText.trim().length === 0
              ? 'Vui lòng nhập giá bán sản phẩm (VNĐ).'
              : issue.message;
        }
      }
      setFieldErrors(nextErrors);
      const firstMessage =
        Object.values(nextErrors)[0] ??
        parsed.error.issues[0]?.message ??
        t('drawer_validation_error');
      setFormError(firstMessage);
      return;
    }

    setSubmitting(true);
    try {
      await (editing
        ? props.onUpdate(editing.id, toUpdateProductPayload(parsed.data, draft.status))
        : props.onCreate(parsed.data));
      props.onClose();
    } catch (error) {
      const resolved = resolveCatalogErrorMessage(error, t('drawer_submit_error'));
      setFormError(resolved.code ? `[${resolved.code}] ${resolved.message}` : resolved.message);
    } finally {
      setSubmitting(false);
    }
  };

  const submitButtonLabel = resolveSubmitLabel({
    submitting,
    isEditing: Boolean(editing),
    savingLabel: t('saving_button'),
    saveChangesLabel: t('save_changes_button'),
    createLabel: t('create_product_button'),
  });

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <button
        type="button"
        aria-label={t('drawer_close_aria')}
        disabled={submitting}
        onClick={props.onClose}
        className="fixed inset-0 cursor-default bg-black/45 backdrop-blur-xs"
      />
      <dialog
        open
        aria-modal="true"
        aria-label={editing ? t('drawer_edit_title') : t('drawer_create_title')}
        className="relative z-10 m-0 flex h-full w-full max-w-5xl flex-col overflow-hidden bg-[#FCF9F2] p-0 shadow-2xl"
      >
        <div className="flex items-center justify-between gap-3 border-b border-[#ECE6DA] bg-white px-4 py-3.5 sm:px-6 sm:py-4">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#FDE8E1] px-2.5 py-0.5 text-[11px] font-extrabold text-[#D95D4C]">
              <SparkleIcon size={12} />
              {editing ? `SKU: ${editing.sku}` : t('drawer_new_badge')}
            </span>
            <h2 className="mt-1 text-base font-black text-[#23272D] sm:text-lg">
              {editing ? t('drawer_edit_title') : t('drawer_create_title')}
            </h2>
          </div>
          <button
            type="button"
            onClick={props.onClose}
            aria-label={t('drawer_close_aria')}
            className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#ECE6DA] bg-white text-[#4B5058] hover:bg-[#FCF9F2]"
          >
            <CloseIcon size={18} />
          </button>
        </div>

        <div className="grid flex-1 grid-cols-1 gap-5 overflow-y-auto p-4 sm:gap-6 sm:p-6 lg:grid-cols-12">
          <AdminProductFormFields
            draft={draft}
            isEditing={Boolean(editing)}
            tags={props.tags}
            meanings={props.meanings}
            formError={formError}
            fieldErrors={fieldErrors}
            onPatch={handlePatch}
            onSubmit={(e) => {
              void handleSubmit(e);
            }}
          />
          <AdminProductPreviewColumn
            editingProduct={editing}
            draft={draft}
            meanings={props.meanings}
          />
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#ECE6DA] bg-white px-4 py-3.5 sm:gap-3 sm:px-6 sm:py-4">
          <button
            type="button"
            onClick={props.onClose}
            className="min-h-10 cursor-pointer rounded-full border border-[#ECE6DA] bg-white px-5 py-2 text-xs font-bold text-[#23272D] hover:bg-[#FCF9F2]"
          >
            {t('cancel_button')}
          </button>
          <button
            type="submit"
            form="admin-product-drawer-form"
            disabled={submitting}
            className="min-h-10 cursor-pointer rounded-full bg-[#EF6B5B] px-6 py-2 text-xs font-extrabold text-white shadow-xs hover:bg-[#D95D4C] disabled:opacity-60"
          >
            {submitButtonLabel}
          </button>
        </div>
      </dialog>
    </div>
  );
};
