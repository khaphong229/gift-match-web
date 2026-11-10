/**
 * Bộ kiểm thử đơn vị cho API Service authApi (kết nối /auth/email/login).
 */

import { describe, expect, it, vi } from 'vitest';
import { axiosClient } from '@/libs/AxiosClient';
import { authApi } from './authApi';

describe('authApi service', () => {
  it('posts credentials to /auth/login and returns response data', async () => {
    const mockResponse = {
      data: {
        token: 'test-token',
        user: {
          id: 'usr_1',
          name: 'Test User',
          email: 'test@example.com',
          initials: 'TU',
          coinBalance: 100,
          role: 'user' as const,
          tier: 'Thành viên Mới',
          notificationsCount: 0,
        },
      },
    };

    const postSpy = vi.spyOn(axiosClient, 'post').mockResolvedValueOnce(mockResponse);

    const result = await authApi.login({
      email: 'test@example.com',
      password: 'password123',
    });

    expect(postSpy).toHaveBeenCalledWith('/auth/email/login', {
      email: 'test@example.com',
      password: 'password123',
    });
    expect(result).toStrictEqual(mockResponse.data);
  });
});
