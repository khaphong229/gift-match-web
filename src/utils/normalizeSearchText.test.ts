import { describe, expect, it } from 'vitest';
import { normalizeSearchText } from './normalizeSearchText';

describe('Vietnamese query normalization', () => {
  it('matches Vietnamese text regardless of accents, case, and spacing', () => {
    expect(normalizeSearchText('  SINH   NHẬT  ')).toBe('sinh nhat');
    expect(normalizeSearchText('Đặng Thị Hương')).toBe('dang thi huong');
  });
});
