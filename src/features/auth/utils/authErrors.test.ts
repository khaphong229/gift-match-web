import { describe, expect, it } from 'vitest';
import { ApiError } from '@/libs/AxiosClient';
import { getAuthErrorMessage } from './authErrors';

describe(getAuthErrorMessage, () => {
  it('reads the message from error details', () => {
    const error = new ApiError('Not Found', {
      status: 404,
      details: { message: 'Không tìm thấy tài khoản với email này' },
    });

    expect(getAuthErrorMessage(error, 'Lỗi')).toBe('Không tìm thấy tài khoản với email này');
  });

  it('reads the first validation error from an errors object', () => {
    const error = new ApiError('Validation Error', {
      status: 422,
      details: { errors: { hash: 'Liên kết không hợp lệ' } },
    });

    expect(getAuthErrorMessage(error, 'Lỗi')).toBe('Liên kết không hợp lệ');
  });

  it('falls back to the error message when details are empty', () => {
    expect(getAuthErrorMessage(new ApiError('Máy chủ bận', { status: 500 }), 'Lỗi')).toBe(
      'Máy chủ bận',
    );
  });
});
