import { describe, expect, it } from 'vitest';
import { resolveConfirmFeedback } from './passwordFeedback';

describe(resolveConfirmFeedback, () => {
  it('returns nothing before the confirmation is typed', () => {
    expect(resolveConfirmFeedback('', 'secret123')).toStrictEqual({});
  });

  it('returns a helper text when both passwords match', () => {
    expect(resolveConfirmFeedback('secret123', 'secret123')).toStrictEqual({
      helperText: 'Mật khẩu trùng khớp',
    });
  });

  it('returns an error when the passwords differ', () => {
    expect(resolveConfirmFeedback('secret12', 'secret123')).toStrictEqual({
      error: 'Mật khẩu xác nhận chưa khớp',
    });
  });
});
