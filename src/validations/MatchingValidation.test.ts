import { describe, expect, it } from 'vitest';
import { MatchingValidation } from './MatchingValidation';

describe('matching validation rules', () => {
  it('validates a correct matching criteria payload', () => {
    const validData = {
      recipientName: 'Anh Tuấn',
      relationship: 'partner',
      occasion: 'Ký hợp đồng',
      understandingLevel: 'new',
      budgetMin: 300_000,
      budgetMax: 500_000,
      interests: ['Uống trà', 'Đeo đồng hồ cơ'],
      meanings: ['Biết ơn', 'Thăng tiến'],
    };

    const result = MatchingValidation.safeParse(validData);
    expect(result.success).toBeTruthy();
  });

  it('rejects recipient name with fewer than 2 characters', () => {
    const invalidData = {
      recipientName: 'A',
      relationship: 'friend',
      occasion: 'Sinh nhật',
      understandingLevel: 'moderate',
      budgetMin: 100_000,
      budgetMax: 200_000,
    };

    const result = MatchingValidation.safeParse(invalidData);
    expect(result.success).toBeFalsy();
  });

  it('rejects budgetMax less than budgetMin', () => {
    const invalidBudget = {
      recipientName: 'Chị Lan',
      relationship: 'boss',
      occasion: 'Sinh nhật',
      understandingLevel: 'deep',
      budgetMin: 500_000,
      budgetMax: 300_000,
    };

    const result = MatchingValidation.safeParse(invalidBudget);
    expect(result.success).toBeFalsy();
    expect(result.error?.issues[0]?.message).toBe(
      'Ngân sách tối đa phải lớn hơn hoặc bằng ngân sách tối thiểu',
    );
  });

  it('rejects negative budget values', () => {
    const negativeBudget = {
      recipientName: 'Mẹ yêu',
      relationship: 'parent',
      occasion: '20/10',
      understandingLevel: 'deep',
      budgetMin: -50_000,
      budgetMax: 200_000,
    };

    const result = MatchingValidation.safeParse(negativeBudget);
    expect(result.success).toBeFalsy();
  });
});
