import { describe, expect, it } from 'vitest';
import type { MatchingCriteria } from '../types';
import { computeAstrologyInsight } from './astrology';

const baseCriteria: MatchingCriteria = {
  recipientName: 'Lan',
  relationship: 'lover',
  occasion: 'Sinh nhật',
  understandingLevel: 'deep',
  interests: ['Nến thơm'],
  meanings: ['Yêu thương & Gắn kết'],
  budgetMin: 300_000,
  budgetMax: 800_000,
};

describe(computeAstrologyInsight, () => {
  it('computes real zodiac, Can Chi element, and life-path numerology from birthDate', () => {
    const insight = computeAstrologyInsight({
      ...baseCriteria,
      birthDate: '1995-08-15',
      estimatedAge: 31,
    });

    expect(insight.zodiac).toBe('Sư Tử');
    expect(insight.element).toContain('Ất Hợi');
    expect(insight.element).toContain('Mệnh Hỏa');
    expect(insight.numerology).toBe('Số chủ đạo 11/2');
    expect(insight.personalitySummary).toContain('Sư Tử');
  });

  it('supports DD/MM/YYYY birthDate format accurately', () => {
    const insight = computeAstrologyInsight({
      ...baseCriteria,
      relationship: 'boss',
      birthDate: '01/03/1976',
    });

    expect(insight.zodiac).toBe('Song Ngư');
    expect(insight.element).toContain('Bính Thìn');
    expect(insight.element).toContain('Mệnh Thổ');
    expect(insight.suitableGiftsAdvice).toContain('Biếu sếp');
  });

  it('returns neutral behavior-based insight without fake Song Ngu data when birthDate is missing', () => {
    const insight = computeAstrologyInsight({
      ...baseCriteria,
      birthDate: '',
      relationship: 'friend',
    });

    expect(insight.element).toBe('Ngũ hành hài hòa');
    expect(insight.numerology).toBe('Phân tích hành vi & ngữ cảnh');
    expect(insight.suitableGiftsAdvice).toContain('bạn bè');
  });
});
