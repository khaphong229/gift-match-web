/**
 * Unit tests cho schema form thêm người nhận.
 */

import { describe, expect, it } from 'vitest';
import { validateRecipientForm } from './RecipientValidation';

const validForm = {
  name: 'Chị Lan',
  birthday: '1990-12-07',
  calendarType: 'SOLAR',
  relationship: 'boss',
  gender: 'female',
  ageGroup: '26_40',
  interestSlugs: ['tra', 'gom-su'],
  avoidSlugs: ['ruou'],
  notes: 'Thích màu xanh ngọc',
};

describe(validateRecipientForm, () => {
  describe('valid forms', () => {
    it('returns trimmed data for a complete form', () => {
      const result = validateRecipientForm({ ...validForm, name: '  Chị Lan  ' });

      expect(result).toStrictEqual({ success: true, data: { ...validForm, name: 'Chị Lan' } });
    });

    it('accepts an empty birthday and a custom relationship', () => {
      const result = validateRecipientForm({
        ...validForm,
        birthday: '',
        relationship: 'Hàng xóm',
      });

      expect(result.success).toBeTruthy();
    });
  });

  describe('invalid forms', () => {
    it('reports missing required choices with field messages', () => {
      const result = validateRecipientForm({
        ...validForm,
        relationship: '  ',
        gender: '',
        ageGroup: '',
      });

      expect(result).toStrictEqual({
        success: false,
        errors: {
          relationship: 'Chọn quan hệ với người nhận',
          gender: 'Chọn giới tính',
          ageGroup: 'Chọn nhóm tuổi',
        },
      });
    });

    it('rejects a single character name', () => {
      const result = validateRecipientForm({ ...validForm, name: 'A' });

      expect(result).toMatchObject({ errors: { name: 'Tên phải có ít nhất 2 ký tự' } });
    });

    it('rejects more than 10 interests', () => {
      const result = validateRecipientForm({
        ...validForm,
        interestSlugs: Array.from({ length: 11 }, (_, index) => `so-thich-${index}`),
      });

      expect(result).toMatchObject({ errors: { interestSlugs: 'Chọn tối đa 10 sở thích' } });
    });

    it('rejects a tag that is both an interest and something to avoid', () => {
      const result = validateRecipientForm({
        ...validForm,
        interestSlugs: ['ruou'],
        avoidSlugs: ['ruou'],
      });

      expect(result).toMatchObject({
        errors: { avoidSlugs: 'Một mục không thể vừa là sở thích vừa cần tránh' },
      });
    });

    it('rejects a birthday outside the ISO format', () => {
      const result = validateRecipientForm({ ...validForm, birthday: '07/12/1990' });

      expect(result.success).toBeFalsy();
    });
  });
});
