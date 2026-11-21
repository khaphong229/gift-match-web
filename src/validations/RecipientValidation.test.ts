/**
 * Unit tests cho RecipientValidation schema.
 *
 * Kiểm tra các validation rules: name length, relationship enum, birthday regex, notes max length.
 */

import { describe, expect, it } from 'vitest';
import { RecipientValidation } from './RecipientValidation';

describe('recipient validation schema', () => {
  describe('valid payloads', () => {
    it('accepts valid full payload', () => {
      const result = RecipientValidation.safeParse({
        name: 'Nguyễn Văn A',
        relationship: 'friend',
        birthday: '1995-10-20',
        notes: 'Thích sách khoa học',
      });
      expect(result.success).toBeTruthy();
    });

    it('accepts valid minimal payload without birthday and notes', () => {
      const result = RecipientValidation.safeParse({
        name: 'Lê Thị C',
        relationship: 'family',
      });
      expect(result.success).toBeTruthy();
    });

    it('accepts empty string for birthday', () => {
      const result = RecipientValidation.safeParse({
        name: 'Phạm Văn D',
        relationship: 'colleague',
        birthday: '',
      });
      expect(result.success).toBeTruthy();
    });

    it('accepts teacher relationship and optional gender', () => {
      const result = RecipientValidation.safeParse({
        name: 'Cô Mai',
        relationship: 'teacher',
        gender: 'female',
      });
      expect(result.success).toBeTruthy();
    });
  });

  describe('invalid payloads', () => {
    it('rejects empty or single character name', () => {
      const result = RecipientValidation.safeParse({
        name: 'A',
        relationship: 'friend',
      });
      expect(result.success).toBeFalsy();
    });

    it('rejects unsupported relationship type', () => {
      const result = RecipientValidation.safeParse({
        name: 'Trần Văn E',
        relationship: 'stranger',
      });
      expect(result.success).toBeFalsy();
    });

    it('rejects invalid birthday format', () => {
      const result = RecipientValidation.safeParse({
        name: 'Hoàng Thị F',
        relationship: 'other',
        birthday: '20-10-1995',
      });
      expect(result.success).toBeFalsy();
    });
  });
});
