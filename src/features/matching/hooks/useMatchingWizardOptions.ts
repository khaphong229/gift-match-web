'use client';

import { useEffect, useState } from 'react';
import { catalogApi } from '@/features/catalog/services/catalogApi';
import type { CatalogMeaningSummary, CatalogTagSummary } from '@/features/catalog/types';
import { interestOptions, meaningOptions, occasionOptions } from '../constants/wizardOptions';
import { registerDynamicCatalogOptions } from '../services/matchingPayloadMapper';

export type WizardOccasionOption = {
  label: string;
  slug: string;
  icon: string;
};

export type WizardMeaningOption = {
  label: string;
  slug: string;
};

export type MatchingWizardOptionsState = {
  occasions: WizardOccasionOption[];
  interests: string[];
  meanings: WizardMeaningOption[];
};

const OCCASION_ICON_BY_SLUG: Record<string, string> = {
  '20-10': '💐',
  'sinh-nhat': '🎂',
  '8-3': '🌸',
  '20-11': '🎓',
  tet: '🧧',
  'giang-sinh': '🎄',
  'tan-gia': '🏡',
  'ky-niem': '🥂',
  'ky-hop-dong': '✒️',
  'tang-bat-ngo': '🎁',
  valentine: '💝',
  'trung-thu': '🏮',
  'tot-nghiep': '🎓',
  'thang-chuc': '🚀',
  'dam-cuoi': '💍',
  'tham-om': '🌿',
  'xin-loi': '🌷',
};

const DEFAULT_WIZARD_OPTIONS: MatchingWizardOptionsState = {
  occasions: occasionOptions,
  interests: interestOptions,
  meanings: meaningOptions,
};

/**
 * Chuyển danh sách Tags & Meanings từ Admin Catalog thành các lựa chọn cho GiGi Wizard.
 * Tự động fallback về hằng số mặc định nếu nhóm nào chưa có dữ liệu.
 *
 * @param tags - Danh sách tag từ `GET /products/tags`.
 * @param meanings - Danh sách ý nghĩa từ `GET /products/meanings`.
 * @returns Bộ lựa chọn Dịp tặng, Sở thích, Thông điệp đã đồng bộ.
 */
export const buildWizardOptionsFromCatalog = (
  tags: readonly CatalogTagSummary[],
  meanings: readonly CatalogMeaningSummary[],
): MatchingWizardOptionsState => {
  const activeTags = tags.filter((tag) => tag.isActive !== false);

  const occasionTags = activeTags.filter((tag) => tag.category.trim().toUpperCase() === 'OCCASION');
  const seenOccasionSlugs = new Set<string>();
  const dynamicOccasions: WizardOccasionOption[] = [];
  for (const tag of occasionTags) {
    const slug = tag.slug.trim().toLowerCase();
    const label = tag.name.trim();
    if (!slug || !label || seenOccasionSlugs.has(slug)) {
      continue;
    }
    seenOccasionSlugs.add(slug);
    dynamicOccasions.push({
      label,
      slug,
      icon: OCCASION_ICON_BY_SLUG[slug] ?? '🎁',
    });
  }
  if (dynamicOccasions.length > 0 && !seenOccasionSlugs.has('tang-bat-ngo')) {
    dynamicOccasions.push({ label: 'Tặng bất ngờ', slug: 'tang-bat-ngo', icon: '🎁' });
  }

  const interestTags = activeTags.filter((tag) => tag.category.trim().toUpperCase() === 'INTEREST');
  const seenInterests = new Set<string>();
  const dynamicInterests: string[] = [];
  for (const tag of interestTags) {
    const label = tag.name.trim();
    if (!label || seenInterests.has(label)) {
      continue;
    }
    seenInterests.add(label);
    dynamicInterests.push(label);
  }

  const activeMeanings = meanings.filter((item) => item.isActive !== false);
  const seenMeaningSlugs = new Set<string>();
  const dynamicMeanings: WizardMeaningOption[] = [];
  for (const item of activeMeanings) {
    const slug = item.slug.trim().toLowerCase();
    const label = item.name.trim();
    if (!slug || !label || seenMeaningSlugs.has(slug)) {
      continue;
    }
    seenMeaningSlugs.add(slug);
    dynamicMeanings.push({ label, slug });
  }

  return {
    occasions: dynamicOccasions.length > 0 ? dynamicOccasions : occasionOptions,
    interests: dynamicInterests.length > 0 ? dynamicInterests : interestOptions,
    meanings: dynamicMeanings.length > 0 ? dynamicMeanings : meaningOptions,
  };
};

/**
 * Tải động Dịp tặng, Sở thích và Thông điệp từ cấu hình Admin (`/admin/tags-meanings`),
 * dùng `wizardOptions.ts` làm fallback tức thì.
 *
 * @returns Bộ lựa chọn cho `MatchingWizard`.
 */
export const useMatchingWizardOptions = (): MatchingWizardOptionsState => {
  const [options, setOptions] = useState<MatchingWizardOptionsState>(DEFAULT_WIZARD_OPTIONS);

  useEffect(() => {
    let isActive = true;

    const loadCatalogOptions = async () => {
      try {
        const [tags, meanings] = await Promise.all([
          catalogApi.listTags(),
          catalogApi.listMeanings(),
        ]);
        if (!isActive) {
          return;
        }
        if (tags.length === 0 && meanings.length === 0) {
          return;
        }
        registerDynamicCatalogOptions(tags, meanings);
        setOptions(buildWizardOptionsFromCatalog(tags, meanings));
      } catch {
        // Giữ nguyên fallback tĩnh khi mất kết nối Catalog Service
      }
    };

    void loadCatalogOptions();

    return () => {
      isActive = false;
    };
  }, []);

  return options;
};
