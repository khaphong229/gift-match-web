import { describe, expect, it } from 'vitest';
import type { Recipient } from '../types';
import {
  getAgeGroupLabel,
  getInterestLabel,
  getRecipientAvatarColors,
  getRecipientInitials,
  getRecipientSummary,
  getRelationshipLabel,
  toTagSlug,
} from './recipientOptions';

const baseRecipient: Recipient = {
  id: '1',
  name: 'Mẹ',
  relationship: 'family',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
};

describe('recipientOptions', () => {
  describe(getRelationshipLabel, () => {
    it('prefers the preset relationship label', () => {
      expect(getRelationshipLabel({ ...baseRecipient, relationshipCode: 'mother' })).toBe('Mẹ');
    });

    it('falls back to the custom relationship then the category', () => {
      expect(
        getRelationshipLabel({
          ...baseRecipient,
          relationship: 'other',
          customRelationship: 'Hàng xóm',
        }),
      ).toBe('Hàng xóm');
      expect(getRelationshipLabel(baseRecipient)).toBe('Gia đình');
    });
  });

  describe(getAgeGroupLabel, () => {
    it('labels preset groups and legacy age ranges', () => {
      expect(getAgeGroupLabel('41_60')).toBe('41–60 tuổi');
      expect(getAgeGroupLabel('over_60')).toBe('Trên 60 tuổi');
      expect(getAgeGroupLabel('46_60')).toBe('46–60 tuổi');
    });
  });

  it('builds the summary line from relationship, gender and age group', () => {
    expect(
      getRecipientSummary({
        ...baseRecipient,
        relationshipCode: 'mother',
        gender: 'female',
        ageGroup: '41_60',
      }),
    ).toBe('Mẹ · Nữ · 41–60 tuổi');
  });

  it('turns typed labels into catalog style tag slugs', () => {
    expect(toTagSlug('  Trà thảo mộc ')).toBe('tra-thao-moc');
    expect(toTagSlug('Đồ ăn & bánh!')).toBe('do-an-banh');
    expect(toTagSlug('!!!')).toBe('');
  });

  it('humanizes interest slugs missing from the preset list', () => {
    expect(getInterestLabel('gom-su')).toBe('Gốm sứ');
    expect(getInterestLabel('tra-thao-moc')).toBe('Tra thao moc');
  });

  it('takes initials from one word or from the first and last words', () => {
    expect(getRecipientInitials('Minh')).toBe('MI');
    expect(getRecipientInitials('Nguyễn Văn An')).toBe('NA');
  });

  it('cycles avatar colors by position', () => {
    expect(getRecipientAvatarColors(3)).toStrictEqual(getRecipientAvatarColors(0));
    expect(getRecipientAvatarColors(1).background).toBe('#23272D');
  });
});
