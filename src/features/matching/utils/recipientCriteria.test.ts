import { describe, expect, it } from 'vitest';
import type { Recipient } from '@/features/recipient/types';
import {
  buildCriteriaFromRecipient,
  mapRecipientToMatchingRelationship,
} from './recipientCriteria';

const buildRecipient = (overrides: Partial<Recipient> = {}): Recipient => ({
  id: '7',
  name: 'Mẹ yêu',
  relationship: 'family',
  relationshipCode: 'mother',
  gender: 'female',
  ageGroup: '41_60',
  interestSlugs: ['tra', 'gom-su'],
  avoidSlugs: ['ruou', 'do-ngot'],
  birthday: '1970-05-12',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...overrides,
});

describe('recipientCriteria', () => {
  it('maps relationshipCode options to matching relationships', () => {
    expect(mapRecipientToMatchingRelationship(buildRecipient({ relationshipCode: 'mother' }))).toBe(
      'mother',
    );
    expect(
      mapRecipientToMatchingRelationship(buildRecipient({ relationshipCode: 'best_friend' })),
    ).toBe('friend');
    expect(mapRecipientToMatchingRelationship(buildRecipient({ relationshipCode: 'lover' }))).toBe(
      'lover',
    );
    expect(mapRecipientToMatchingRelationship(buildRecipient({ relationshipCode: 'boss' }))).toBe(
      'boss',
    );
  });

  it('falls back to relationship category and infers relationship from name/customRelationship', () => {
    expect(
      mapRecipientToMatchingRelationship(
        buildRecipient({ relationshipCode: undefined, relationship: 'family' }),
      ),
    ).toBe('parent');
    expect(
      mapRecipientToMatchingRelationship(
        buildRecipient({
          relationshipCode: undefined,
          relationship: 'other',
          name: 'Bạn gái Linh',
        }),
      ),
    ).toBe('lover');
    expect(
      mapRecipientToMatchingRelationship(
        buildRecipient({ relationshipCode: undefined, relationship: 'teacher', name: 'Cô Hoa' }),
      ),
    ).toBe('teacher');
  });

  it('leaves occasion and budget unselected when profile has no budget and formats tags', () => {
    const criteria = buildCriteriaFromRecipient(buildRecipient());

    expect(criteria).toStrictEqual({
      recipientId: 7,
      recipientName: 'Mẹ yêu',
      relationship: 'mother',
      occasion: '',
      occasionDate: '',
      understandingLevel: 'deep',
      jobTitle: '',
      ageGroup: '41_60',
      estimatedAge: 50,
      birthDate: '1970-05-12',
      interests: ['Trà', 'Gốm sứ'],
      avoidNotes: 'Rượu, Đồ ngọt',
      notes: undefined,
      meanings: ['Sức khỏe & Dồi dào', 'Biết ơn & Trân quý'],
      budgetMin: 0,
      budgetMax: 0,
      gender: 'female',
      relationshipStage: undefined,
      tone: undefined,
    });
  });

  it('preserves valid recipient budget and sets moderate understanding when fewer than 2 interests', () => {
    const criteria = buildCriteriaFromRecipient(
      buildRecipient({
        id: '12',
        relationshipCode: 'best_friend',
        relationship: 'friend',
        gender: undefined,
        ageGroup: '18_25',
        interestSlugs: ['sach'],
        avoidSlugs: undefined,
        notes: 'Thích màu xanh ngọc',
        budgetMin: 300_000,
        budgetMax: 800_000,
      }),
    );

    expect(criteria).toMatchObject({
      recipientId: 12,
      relationship: 'friend',
      occasion: '',
      gender: 'unknown',
      ageGroup: '18_25',
      estimatedAge: 22,
      understandingLevel: 'moderate',
      interests: ['Sách'],
      avoidNotes: '',
      notes: 'Thích màu xanh ngọc',
      budgetMin: 300_000,
      budgetMax: 800_000,
    });
  });
});
