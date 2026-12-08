import { describe, expect, it } from 'vitest';
import type { Recipient } from '../types';
import {
  getAgeGroupLabel,
  getInterestLabel,
  getRecipientInitial,
  getRelationshipLabel,
  matchesRecipientFilter,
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

  it('turns typed labels into catalog style tag slugs', () => {
    expect(toTagSlug('  Trà thảo mộc ')).toBe('tra-thao-moc');
    expect(toTagSlug('Đồ ăn & bánh!')).toBe('do-an-banh');
    expect(toTagSlug('!!!')).toBe('');
  });

  it('humanizes interest slugs missing from the preset and catalog lists', () => {
    expect(getInterestLabel('gom-su')).toBe('Gốm sứ');
    expect(getInterestLabel('tra-thao-moc')).toBe('Trà thảo mộc');
    expect(getInterestLabel('banh-ngot-thu-cong')).toBe('Banh ngot thu cong');
  });

  it('takes the first letter of the name as initial', () => {
    expect(getRecipientInitial('  nguyễn Thị Lan')).toBe('N');
    expect(getRecipientInitial('Mẹ yêu')).toBe('M');
  });

  describe(matchesRecipientFilter, () => {
    it('keeps every recipient for the all filter', () => {
      expect(matchesRecipientFilter(baseRecipient, 'all')).toBeTruthy();
    });

    it('matches relationship groups', () => {
      expect(matchesRecipientFilter(baseRecipient, 'family')).toBeTruthy();
      expect(matchesRecipientFilter(baseRecipient, 'friend')).toBeFalsy();
    });

    it('matches lovers by relationship code', () => {
      const lover: Recipient = {
        ...baseRecipient,
        relationship: 'other',
        relationshipCode: 'lover',
      };

      expect(matchesRecipientFilter(lover, 'lover')).toBeTruthy();
      expect(matchesRecipientFilter(baseRecipient, 'lover')).toBeFalsy();
    });

    it('matches teacher and custom other recipients under the other filter without lovers', () => {
      const teacher: Recipient = { ...baseRecipient, relationship: 'teacher' };
      const customOther: Recipient = {
        ...baseRecipient,
        relationship: 'other',
        customRelationship: 'Hàng xóm',
      };
      const lover: Recipient = {
        ...baseRecipient,
        relationship: 'other',
        relationshipCode: 'lover',
      };

      expect(matchesRecipientFilter(teacher, 'other')).toBeTruthy();
      expect(matchesRecipientFilter(customOther, 'other')).toBeTruthy();
      expect(matchesRecipientFilter(lover, 'other')).toBeFalsy();
      expect(matchesRecipientFilter(baseRecipient, 'other')).toBeFalsy();
    });
  });
});
