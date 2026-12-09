import { describe, expect, it } from 'vitest';
import type { CatalogMeaningSummary, CatalogTagSummary } from '@/features/catalog/types';
import {
  interestOptions as defaultInterests,
  meaningOptions as defaultMeanings,
  occasionOptions as defaultOccasions,
} from '../constants/wizardOptions';
import {
  buildCreateSessionPayload,
  humanizeMatchingText,
  registerDynamicCatalogOptions,
} from '../services/matchingPayloadMapper';
import { buildWizardOptionsFromCatalog } from './useMatchingWizardOptions';

describe(buildWizardOptionsFromCatalog, () => {
  it('maps active OCCASION, INTEREST tags and meanings from Admin Catalog and appends tang-bat-ngo', () => {
    const tags: CatalogTagSummary[] = [
      { id: 1, name: 'Sinh nhật', slug: 'sinh-nhat', category: 'OCCASION', isActive: true },
      { id: 2, name: 'Lễ đã tắt', slug: 'le-da-tat', category: 'OCCASION', isActive: false },
      { id: 3, name: 'Đồ phong thủy', slug: 'do-phong-thuy', category: 'INTEREST', isActive: true },
      { id: 4, name: 'Sở thích ẩn', slug: 'hidden-int', category: 'INTEREST', isActive: false },
      { id: 5, name: '26-35 tuổi', slug: '26_35', category: 'AGE_GROUP', isActive: true },
    ];
    const meanings: CatalogMeaningSummary[] = [
      {
        id: 1,
        name: 'Tài lộc & May mắn',
        slug: 'tai-loc',
        description: 'Chúc may mắn',
        defaultQuote: null,
        isActive: true,
      },
      {
        id: 2,
        name: 'Ý nghĩa cũ',
        slug: 'y-nghia-cu',
        description: 'Ẩn',
        defaultQuote: null,
        isActive: false,
      },
    ];

    const result = buildWizardOptionsFromCatalog(tags, meanings);

    expect(result.occasions).toStrictEqual([
      { label: 'Sinh nhật', slug: 'sinh-nhat', icon: '🎂' },
      { label: 'Tặng bất ngờ', slug: 'tang-bat-ngo', icon: '🎁' },
    ]);
    expect(result.interests).toStrictEqual(['Đồ phong thủy']);
    expect(result.meanings).toStrictEqual([{ label: 'Tài lộc & May mắn', slug: 'tai-loc' }]);
  });

  it('falls back to static wizardOptions when catalog returns empty lists', () => {
    const result = buildWizardOptionsFromCatalog([], []);

    expect(result.occasions).toStrictEqual(defaultOccasions);
    expect(result.interests).toStrictEqual(defaultInterests);
    expect(result.meanings).toStrictEqual(defaultMeanings);
  });

  it('registers dynamic label <-> slug mappings for custom Admin tags and meanings', () => {
    const tags: CatalogTagSummary[] = [
      {
        id: 99,
        name: 'Đồ phong thủy',
        slug: 'do-phong-thuy',
        category: 'INTEREST',
        isActive: true,
      },
    ];
    const meanings: CatalogMeaningSummary[] = [
      {
        id: 88,
        name: 'Tài lộc & May mắn',
        slug: 'tai-loc',
        description: 'May mắn',
        defaultQuote: null,
        isActive: true,
      },
    ];

    registerDynamicCatalogOptions(tags, meanings);

    const payload = buildCreateSessionPayload(
      {
        recipientName: 'Sếp',
        relationship: 'boss',
        occasion: 'Sinh nhật',
        understandingLevel: 'moderate',
        interests: ['Đồ phong thủy'],
        meanings: ['Tài lộc & May mắn'],
        budgetMin: 500_000,
        budgetMax: 1_000_000,
      },
      1,
    );

    expect(payload.interestSlugs).toStrictEqual(['do-phong-thuy']);
    expect(payload.meaningSlugs).toStrictEqual(['tai-loc']);
    expect(humanizeMatchingText('Khớp sở thích: do-phong-thuy')).toBe(
      'Khớp sở thích: Đồ phong thủy',
    );
  });
});
